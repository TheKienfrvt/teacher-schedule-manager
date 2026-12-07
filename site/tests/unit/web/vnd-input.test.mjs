import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatVndInput, normalizeVndInput } from '../../../src/web/formatting/vnd-input.ts'

test('formats whole VND amounts while typing and pasting', () => {
  assert.equal(normalizeVndInput('100.000'), '100000')
  assert.equal(normalizeVndInput('1 000 000'), '1000000')
  assert.equal(formatVndInput('100000'), '100.000')
  assert.equal(formatVndInput('1000000'), '1.000.000')
  assert.equal(formatVndInput(''), '')
})

test('keeps a leading minus for signed adjustments', () => {
  assert.equal(normalizeVndInput('-100.000', true), '-100000')
  assert.equal(formatVndInput('-100000'), '-100.000')
  assert.equal(normalizeVndInput('-', true), '-')
  assert.equal(normalizeVndInput('-100000'), '100000')
})
