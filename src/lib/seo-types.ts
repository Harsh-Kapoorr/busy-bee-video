export interface SpecItem {
  label: string;
  value: string;
  note?: string;
}

export interface WorkedExample {
  scenario: string;
  inputLabel: string;
  outputLabel: string;
  settingsSummary: string;
  processingPath: string;
}

export interface ComparisonRow {
  criterion: string;
  leftValue: string;
  rightValue: string;
}
