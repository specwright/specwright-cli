import type { InterviewQuestion, InterviewResponse } from './types.js';

export type ValidationResult = { valid: true } | { valid: false; error: string };

export function validateResponse(
  question: InterviewQuestion,
  response: InterviewResponse
): ValidationResult {
  if (question.required && isEmpty(response)) {
    return { valid: false, error: 'This question requires an answer.' };
  }

  if (isEmpty(response)) {
    return { valid: true };
  }

  switch (question.inputType) {
    case 'text':
      return validateText(response);
    case 'multiline':
      return validateMultiline(response);
    case 'select':
      return validateSelect(response, question.options);
    case 'multiselect':
      return validateMultiSelect(response, question.options);
    default:
      return { valid: true };
  }
}

function isEmpty(response: InterviewResponse): boolean {
  if (typeof response === 'string') {
    return response.trim().length === 0;
  }
  if (Array.isArray(response)) {
    return response.length === 0;
  }
  return Object.keys(response).length === 0;
}

function validateText(response: InterviewResponse): ValidationResult {
  if (typeof response !== 'string') {
    return { valid: false, error: 'Expected a text response.' };
  }
  if (response.trim().length === 0) {
    return { valid: false, error: 'Response cannot be empty.' };
  }
  return { valid: true };
}

function validateMultiline(response: InterviewResponse): ValidationResult {
  if (typeof response !== 'string') {
    return { valid: false, error: 'Expected a text response.' };
  }
  if (response.trim().length === 0) {
    return { valid: false, error: 'Response cannot be empty.' };
  }
  return { valid: true };
}

function validateSelect(response: InterviewResponse, options?: string[]): ValidationResult {
  if (typeof response !== 'string') {
    return { valid: false, error: 'Expected a single selection.' };
  }

  if (options && options.length > 0 && !options.includes(response)) {
    return { valid: false, error: `Please select one of: ${options.join(', ')}` };
  }

  return { valid: true };
}

function validateMultiSelect(response: InterviewResponse, options?: string[]): ValidationResult {
  if (!Array.isArray(response)) {
    return { valid: false, error: 'Expected multiple selections.' };
  }

  if (options && options.length > 0) {
    const invalidSelections = response.filter((r) => !options.includes(r));
    if (invalidSelections.length > 0) {
      return {
        valid: false,
        error: `Invalid selections: ${invalidSelections.join(', ')}`,
      };
    }
  }

  return { valid: true };
}
