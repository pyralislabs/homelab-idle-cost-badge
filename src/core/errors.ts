export class InputValidationError extends Error {
  readonly issues: readonly { field: string; message: string }[];

  constructor(issues: { field: string; message: string }[]) {
    super(`Input validation failed with ${issues.length} issue(s)`);
    this.name = "InputValidationError";
    this.issues = issues;
  }
}
