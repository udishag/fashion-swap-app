import assert from 'node:assert/strict'
import {distance,styleScore,tier,pickup,photoKey} from './meetup.mjs'
const url='https://example.org/storage/v1/object/public/items/'+photoKey('Kingston','abc','jpg')
assert.equal(pickup(url),'Kingston')
assert.equal(pickup('public/abc.jpg'),'')
assert.equal(distance('Toronto',''),null)
assert.equal(styleScore(null,242),null)
assert.equal(styleScore(90,null),90)
assert.equal(styleScore(90,distance('Toronto','Toronto')),90)
const km=distance('Toronto',pickup(url))
assert.ok(km>230&&km<260)
assert.equal(styleScore(90,km),90)
assert.ok(tier(0)<tier(null)&&tier(null)<tier(km))
console.log(km,styleScore(90,km))
