import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateAccess} from '../src/lib/accountValidation.ts';
const valid={name:'Customer',email:'person@example.com',password:'A unique password 123'};
test('account access gives guidance for each missing field',()=>{assert.deepEqual(Object.keys(validateAccess({name:' ',email:'',password:''},true)),['name','email','password']);});
test('login accepts existing shorter passwords without weakening registration rules',()=>{assert.deepEqual(validateAccess({...valid,password:'existing'},false),{});assert.ok(validateAccess({...valid,password:'existing'},true).password);});
test('validation checks email format and preserves usable surrounding whitespace',()=>{assert.ok(validateAccess({...valid,email:'broken@'},false).email);assert.deepEqual(validateAccess({...valid,email:' person@example.com '},false),{});});
test('registration enforces the backend password byte limit for unicode',()=>{assert.ok(validateAccess({...valid,password:'💫'.repeat(24)},true).password);assert.deepEqual(validateAccess(valid,true),{});});
