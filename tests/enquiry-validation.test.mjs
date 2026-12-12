import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enquiryFieldError, validateEnquiry } from '../apps/marketing/src/lib/enquiry-validation.ts';

// App.tsx split, step 1 (DESIGN §6.1) — enquiry validation extracted to
// lib/enquiry-validation.ts. Behavioural tests: these EXECUTE the extracted
// functions instead of grepping source (the module-private copies in
// App.tsx had zero behavioural coverage). Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const enquiryHook = readFileSync(join(SRC, 'lib/useEnquiry.ts'), 'utf8');

// --- 1. Name field ---

test('validation: an empty or one-character name is an error', () => {
  assert.equal(enquiryFieldError('name', ''), 'name');
  assert.equal(enquiryFieldError('name', '   '), 'name');
  assert.equal(enquiryFieldError('name', 'A'), 'name');
  assert.equal(enquiryFieldError('name', ' أ'), 'name');
});

test('validation: a two-character name passes, in either language', () => {
  assert.equal(enquiryFieldError('name', 'Ah'), undefined);
  assert.equal(enquiryFieldError('name', 'أحمد'), undefined);
  assert.equal(enquiryFieldError('name', '  Ahmed  '), undefined);
});

// --- 2. Phone field (delegates to lib/phone.ts) ---

test('validation: an Egyptian mobile passes in every accepted spelling', () => {
  assert.equal(enquiryFieldError('phone', '01154684553'), undefined);
  assert.equal(enquiryFieldError('phone', '+201154684553'), undefined);
  assert.equal(enquiryFieldError('phone', '00201154684553'), undefined);
  assert.equal(enquiryFieldError('phone', '٠١١٥٤٦٨٤٥٥٣'), undefined);
  assert.equal(enquiryFieldError('phone', '011 5468 4553'), undefined);
});

test('validation: a short, empty or non-Egyptian phone is an error', () => {
  assert.equal(enquiryFieldError('phone', ''), 'phone');
  assert.equal(enquiryFieldError('phone', '0115468455'), 'phone');
  assert.equal(enquiryFieldError('phone', '12345678901'), 'phone');
  assert.equal(enquiryFieldError('phone', 'not a phone'), 'phone');
});

// --- 3. Whole-form validation ---

test('validation: validateEnquiry returns both error keys when both fields fail', () => {
  assert.deepEqual(validateEnquiry({ name: '', phone: '' }), { name: 'name', phone: 'phone' });
});

test('validation: validateEnquiry returns only the failing field', () => {
  assert.deepEqual(validateEnquiry({ name: 'Ahmed', phone: '011' }), { phone: 'phone' });
  assert.deepEqual(validateEnquiry({ name: 'A', phone: '01154684553' }), { name: 'name' });
});

test('validation: validateEnquiry returns an empty object when valid', () => {
  assert.deepEqual(validateEnquiry({ name: 'Ahmed', phone: '01154684553' }), {});
  assert.deepEqual(validateEnquiry({ name: 'أحمد', phone: '+201154684553' }), {});
});

// --- 4. Wiring: App.tsx uses the lib module and defines nothing itself ---

test('wiring: lib/useEnquiry imports the validation from lib/enquiry-validation', () => {
  assert.ok(
    enquiryHook.includes("import { validateEnquiry, enquiryFieldError, type EnquiryErrors } from './enquiry-validation';"),
    'lib/useEnquiry does not import the validation from lib/enquiry-validation',
  );
  assert.ok(!app.includes('function validateEnquiry'), 'App.tsx still defines validateEnquiry');
  assert.ok(!app.includes('function enquiryFieldError'), 'App.tsx still defines enquiryFieldError');
  assert.ok(!app.includes('type EnquiryErrors ='), 'App.tsx still defines EnquiryErrors');
});
