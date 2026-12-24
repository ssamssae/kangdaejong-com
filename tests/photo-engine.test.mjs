import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dimensions } from '../src/lib/photo/engine.js';
const sharp=createRequire(new URL('../photo-app/package.json',import.meta.url))('sharp');
const input=sharp({create:{width:120,height:80,channels:4,background:'#98765480'}});
const bufferOf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
test('predecode bounds accept PNG, progressive JPEG and both WebP encodings',async()=>{
 for(const b of [await input.clone().png().toBuffer(),await input.clone().jpeg({progressive:true}).toBuffer(),await input.clone().webp().toBuffer(),await input.clone().webp({lossless:true}).toBuffer()])assert.deepEqual(dimensions(bufferOf(b)),{width:120,height:80});
});
test('spoofed and truncated formats fail before decode; huge dimensions are blocked',async()=>{
 for(const b of [Buffer.from('<svg/>'),Buffer.from([255,216,255,224,0,100])])assert.throws(()=>dimensions(bufferOf(b)));
 // T-261224-043: 한도는 화소 수(폭×높이)다. 예전 자료는 120×80 그림의 폭만 100000 으로 바꿨다 — 800만 화소라 한도를 넘지 않아 막히지 않았다.
 // 한도는 손님에게 보이는 약속(「2,400만 화소 이하」)이라 숫자로 적는다. catalog.maxPixels 에서 읽으면 그 값이 바뀔 때 시험이 따라가 버린다.
 const LIMIT=24_000_000,png=await input.clone().png().toBuffer();
 const sized=(width,height)=>{const b=Buffer.from(png);b.writeUInt32BE(width,16);b.writeUInt32BE(height,20);return bufferOf(b);};
 // 한도까지는 통과: 한도보다 1 화소 적은 것, 딱 한도인 것(2,400만 화소 카메라 사진 6000×4000 포함).
 for(const [width,height] of [[LIMIT-1,1],[LIMIT,1],[6000,4000]])assert.deepEqual(dimensions(sized(width,height)),{width,height});
 // 한도를 넘으면 막힘: 1 화소 많은 것, 한 줄 더 긴 것, 아주 큰 것.
 for(const [width,height] of [[LIMIT+1,1],[6000,4001],[100000,100000]])assert.throws(()=>dimensions(sized(width,height)),/2,400만/,`${width}x${height}`);
});
test('animated PNG/WebP containers cannot silently become still photos',async()=>{
 const png=await input.clone().png().toBuffer(),chunk=Buffer.alloc(20);chunk.writeUInt32BE(8,0);chunk.write('acTL',4);const animated=Buffer.concat([png.subarray(0,33),chunk,png.subarray(33)]);assert.throws(()=>dimensions(bufferOf(animated)),/움직이지/);
 const webp=Buffer.alloc(30);webp.write('RIFF');webp.writeUInt32LE(22,4);webp.write('WEBPVP8X',8);webp.writeUInt32LE(10,16);webp[20]=2;assert.throws(()=>dimensions(bufferOf(webp)),/움직이지/);
});
