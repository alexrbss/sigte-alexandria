import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProfile} from '../backend/profile-validation.mjs';
const input={name:' Rubens ',email:'rubens@example.com',phone:'',city:'Alexandria',role:'Gestor',userId:'someone-else',photoKey:'not-mine'};
test('profile only accepts editable fields and normalizes them',()=>{
 const {profile}=parseProfile(JSON.stringify(input)); assert.equal(profile.name,'Rubens');assert.equal(profile.userId,undefined);assert.equal(profile.photoKey,undefined);
});
test('profile rejects invalid fields and unsupported or mismatched photos',()=>{
 for(const value of [null,[],{...input,name:''},{...input,email:'invalid'},{...input,phone:42},{...input,name:'x'.repeat(101)},{...input,photo:{contentType:'image/svg+xml',base64:Buffer.from('<svg/>').toString('base64')}},{...input,photo:{contentType:'image/jpeg',base64:'not-base64'}}])assert.throws(()=>parseProfile(JSON.stringify(value)));
});
test('profile validates image signature and size',()=>{
 const bytes=Buffer.from([137,80,78,71,13,10,26,10,0]);
 const photo={contentType:'image/png',base64:bytes.toString('base64')};
 assert.equal(parseProfile(JSON.stringify({...input,photo})).photo.extension,'png');
 assert.throws(()=>parseProfile(JSON.stringify({...input,photo:{...photo,contentType:'image/jpeg'}})));
 assert.throws(()=>parseProfile(JSON.stringify({...input,photo:{...photo,base64:Buffer.alloc(1024*1024+1).toString('base64')}})));
});
