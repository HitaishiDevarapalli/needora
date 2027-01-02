/** One step of an OSRM route. */
export interface RouteStep { name?: string; ref?: string; destinations?: string; distance?: number; maneuver?: { type?: string; modifier?: string; exit?: number } }

const TURNS: Record<string, string> = {
  left: 'Turn left', right: 'Turn right', 'slight left': 'Keep slightly left', 'slight right': 'Keep slightly right',
  'sharp left': 'Take a sharp left', 'sharp right': 'Take a sharp right', straight: 'Go straight', uturn: 'Make a U-turn',
};
const SIDES: Record<string, string> = { left: 'left', right: 'right', 'slight left': 'left', 'slight right': 'right', 'sharp left': 'left', 'sharp right': 'right' };
const ordinal = (count: number) => `${count}${count % 10 === 1 && count !== 11 ? 'st' : count % 10 === 2 && count !== 12 ? 'nd' : count % 10 === 3 && count !== 13 ? 'rd' : 'th'}`;

/** Says a step the way a person would: "Turn left onto MG Road". */
export function sayStep({ name, ref, maneuver = {} }: RouteStep): string {
  const { type = '', modifier = '', exit } = maneuver;
  const road = name || ref || '';
  const onto = road ? ` onto ${road}` : '', along = road ? ` on ${road}` : '';
  const side = SIDES[modifier];
  switch (type) {
    case 'depart': return road ? `Start on ${road}` : 'Start from where you are';
    case 'arrive': return side ? `You have arrived. The place is on your ${side}` : 'You have arrived';
    case 'roundabout':
    case 'rotary': return `At the roundabout, take the ${exit ? `${ordinal(exit)} ` : ''}exit${onto}`;
    case 'roundabout turn': return `At the roundabout, ${side ? `turn ${side}` : 'go straight'}${onto}`;
    case 'exit roundabout':
    case 'exit rotary': return `Leave the roundabout${onto}`;
    case 'end of road': return `At the end of the road, ${side ? `turn ${side}` : 'go straight'}${onto}`;
    case 'fork': return `Where the road splits, keep ${side || 'straight'}${onto}`;
    case 'merge': return `Join the road${side ? ` on the ${side}` : ''}${onto}`;
    case 'on ramp': return `Take the slip road${side ? ` on the ${side}` : ''}${onto}`;
    case 'off ramp': return `Take the exit${side ? ` on the ${side}` : ''}${onto}`;
    case 'new name': return road ? `Continue on ${road}` : 'Continue straight';
    default: return modifier === 'straight' || !TURNS[modifier] ? `Continue straight${along}` : `${TURNS[modifier]}${onto}`;
  }
}

/** The steps worth reading: leaving a roundabout is part of entering it, and its length is added to the step before. */
export function saySteps(steps: RouteStep[]) {
  const said: { instruction: string; metres: number }[] = [];
  for (const step of steps) {
    const metres = Number(step.distance) || 0, last = said[said.length - 1];
    if (last && /^exit (roundabout|rotary)$/.test(step.maneuver?.type || '')) { last.metres += metres; continue; }
    said.push({ instruction: sayStep(step), metres });
  }
  return said;
}

export const sayDistance = (metres: number) => (metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`);
export function sayTime(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60)), hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && `${hours} ${hours === 1 ? 'hour' : 'hours'}`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ');
}
