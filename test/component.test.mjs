import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import manifest from '../component/component.json' with {type:'json'}
import connector from '../component/connectors/paperless.json' with {type:'json'}
import archive from '../component/views/archive.json' with {type:'json'}
import filing from '../component/views/import.json' with {type:'json'}
import widget from '../component/widgets/counts.json' with {type:'json'}
import cases from './fixtures/contracts.json' with {type:'json'}
import fixture from './fixtures/preview.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}

const op = id => connector.operations.find(v => v.id === id)
const action = (page, id) => page.actions.find(v => v.id === id).input
const accepted = (name) => cases.find(v => v.operation === name && v.expect === 'accept').output

test('One self-hosted service. Every operation is closed, scoped and exercised', () => {
  assert.equal(manifest.id, 'paperless')
  assert.equal(manifest.minAidesVersion, '0.8.6')
  assert.deepEqual(connector.connections, [{id:'paperless',origin:'https://paperless.invalid'}])
  assert.deepEqual(connector.resources, [{id:'tag',type:'directory'}])
  assert.equal(connector.operations.length, 10)
  for (const row of connector.operations) {
    const {id, execution, availability} = row
    const local = ['list', 'read'].includes(id)
    assert.deepEqual(row.resources, ['tag'])
    assert.equal(execution.adapter, 'host')
    assert.equal(execution.capability, local ? 'file' : 'service')
    assert.equal(row.connection, local ? undefined : 'paperless')
    assert.equal(execution.profile?.id, row.connection)
    assert.equal(row.input.additionalProperties, false)
    assert.equal(row.output.additionalProperties, false)
    assert.deepEqual(row.effects, local ? ['read'] : [id === 'upload' ? 'create' : id === 'update' ? 'update' : 'read','outbound'])
    assert.deepEqual(availability, id === 'search' ? ['view','agent'] : id === 'count' ? ['view','widget'] : ['view'])
    assert.ok(accepted(id))
    assert.ok(cases.some(v => v.operation === id && v.expect === 'deny'))
  }
})

test('Aggregate widget exposes no titles and opens the archive', () => {
  assert.deepEqual(widget.actions, [])
  assert.deepEqual(widget.dataSources.map(v => v.operation), ['count'])
  assert.equal(widget.target, 'archive')
  assert.deepEqual(Object.keys(op('count').output.properties.items.items.properties), ['tag','count'])
  assert.equal(fixture.search.items[0].title, fixture.search.items[1].title)
  assert.notEqual(fixture.search.items[0].id, fixture.search.items[1].id)
})

test('Category count previews show a single category and a check time without querying Paperless', () => {
  assert.equal(widget.size, 'medium')
  const {version, variants, sample} = widget.widgetPresentation
  assert.equal(version, 1)
  assert.deepEqual(variants, {small:{maxRows:1}, medium:{maxRows:3}, large:{maxRows:6}})
  for (const [locale, category, documents] of [[en,'Category 9','24 documents'],[zh,'分类 9','24 份档案']]) {
    const resolve = key => locale[key.slice('@l10n:'.length)]
    const rows = sample.rows.map(({title,value}) => [resolve(title),resolve(value)])
    assert.deepEqual(rows, [[category,documents], [locale['field.asOf'],'09:45']])
  }
  assert.deepEqual(widget.dataSources.map(v => v.input), [{}])
  assert.equal(op('count').output.properties.items.maxItems, 1)
})

test('Draft edits and previews remain bound to the selected version', () => {
  const draft = action(archive, 'compare')
  assert.deepEqual(action(archive,'update'), {...draft,review:'$result.review'})
  for (const id of ['compare','update','versions','preview']) {
    const input = action(archive,id)
    assert.equal(input.resource,'$data.search.resource')
    assert.equal(input.version,'$row.version')
    assert.equal(input.id,'$row.id')
  }
  assert.equal(action(archive,'preview').revision,'$state.revision')
  assert.equal(archive.state.original,true)
  assert.equal(action(archive,'preview').original,'$state.original')
  assert.equal(op('update').input.properties.owner, undefined)
})

test('Selected host file, task receipt and recovery are independent actions', () => {
  assert.deepEqual(action(filing,'upload'),{resource:'$data.count.resource',handle:'$result.handle',name:'$result.name',digest:'$result.digest'})
  assert.deepEqual(op('upload').output.properties.status.enum,['processing'])
  assert.equal(action(filing,'task').reference,'$result.reference')
  assert.equal(action(filing,'resume').reference,'$state.reference')
  assert.equal(filing.actions.find(v=>v.id==='resume').operation,'task')
  assert.equal(op('task').execution.action,'read')
  assert.ok(op('task').output.properties.status.enum.includes('duplicate'))
})

test('Both languages cover all user-visible controls and unverified invoice handling', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  for (const page of [archive,filing,widget]) {
    for (const m of JSON.stringify(page).matchAll(/@l10n:([^"]+)/g)) {
      assert.ok(en[m[1]] && zh[m[1]], m[1])
    }
  }
  const skill = readFileSync(new URL('../component/skills/find/SKILL.md',import.meta.url),'utf8')
  for (const phrase of ['local model','unverified','待核实','never resend automatically']) assert.ok(skill.includes(phrase))
})

test('A rendered row can supply every argument from its reviewed action chain', () => {
  for (const page of [archive, filing]) {
    for (const a of page.actions) {
      const prev = {upload:'read', task:'upload', update:'compare'}[a.id]
      const state = {...page.state, reference:accepted('upload').reference, newTags:'9,77',newTitle:'Computer receipt'}
      const context = {$state:state, $data:fixture, $result:prev && accepted(prev),
        $row:page === archive ? fixture.search.items[0] : fixture.list.items[0]}
      const input = Object.fromEntries(Object.entries(a.input).map(([k,v]) => {
        const resolved = v.split('.').reduce((data,field) => data?.[field],context)
        assert.notEqual(resolved,undefined,k)
        return [k,resolved]
      }))
      const schema = op(a.operation).input
      assert.deepEqual(Object.keys(input).sort(),schema.required.toSorted())
      for (const [key,value] of Object.entries(input)) {
        const expected = schema.properties[key].type
        assert.equal(Number.isInteger(value) ? 'integer' : typeof value, expected)
      }
      if(a.id === 'update') assert.equal(input.review, accepted('compare').review)
      if(a.id === 'upload') assert.equal(input.digest, accepted('read').digest)
    }
  }
})
