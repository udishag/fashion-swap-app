import assert from 'node:assert/strict'
import {distance,match,tier,pickup,photoKey} from './meetup.mjs'
const url='https://example.org/storage/v1/object/public/items/'+photoKey('Kingston','abc','jpg')
assert.equal(pickup(url),'Kingston')
assert.equal(pickup('public/abc.jpg'),'')
assert.equal(distance('Toronto',''),null)
assert.equal(match(null,242),null)
assert.equal(match(90,null),90)
assert.equal(match(90,distance('Toronto','Toronto')),90)
const km=distance('Toronto',pickup(url))
assert.ok(km>230&&km<260)
assert.ok(match(100,km)<=5)
assert.ok(tier(0)<tier(null)&&tier(null)<tier(km))
console.log(km,match(90,km))
