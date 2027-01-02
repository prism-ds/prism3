/** "2 variables and 1 style": what a line about both counts (#678). */
export const countOf = (variables: number, styles: number): string => [[variables, 'variable'], [styles, 'style']].flatMap(([n, w]) => (n ? [`${n} ${w}${n === 1 ? '' : 's'}`] : [])).join(' and ');
