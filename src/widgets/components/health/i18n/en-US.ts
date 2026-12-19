export default {
  meta: { title: 'BMI · Body Fat · BMR', description: 'Estimate BMI, body fat, and basal metabolic rate' },
  bodyFat: 'Body fat', estimate: 'Deurenberg estimate', height: 'Height', weight: 'Weight', age: 'Age', years: 'yr', sex: 'Sex', male: 'Male', female: 'Female',
  category: { muted: 'Enter your measurements', low: 'Underweight', normal: 'Normal', high: 'Overweight', obese: 'Obese' },
  note: 'Body fat and BMR are estimates for reference only, not a substitute for medical testing.',
} as const
