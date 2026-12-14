export interface GuaShaZone {
  id: string;
  name: string;
  /** Seconds in the full routine. */
  seconds: number;
  /** Seconds in the one-minute minimum, or 0 if skipped there. */
  minSeconds: number;
  /** One-line technique cue. */
  cue: string;
}

export const guaSha = {
  title: 'Gua sha',
  fullLabel: '5 minute routine',
  minLabel: '1 minute minimum',
  /** Always the first step, shown before the timer starts. */
  prep: 'Wash your face and add a few drops of oil or a slippery serum. The stone should glide, not drag.',
  zones: [
    { id: 'prep', name: 'Oil and settle', seconds: 20, minSeconds: 0, cue: 'Warm the oil between your palms and press it in. Take one slow breath.' },
    { id: 'neck', name: 'Neck', seconds: 50, minSeconds: 0, cue: 'Stroke from the collarbone up toward the jaw, flat stone, light pressure, one side then the other.' },
    { id: 'jaw', name: 'Jaw', seconds: 45, minSeconds: 20, cue: 'Start at the chin and sweep along the jawbone to the ear, with the stone tilted at a low angle.' },
    { id: 'cheeks', name: 'Cheeks', seconds: 55, minSeconds: 25, cue: 'Glide from beside the nose out toward the ear and up toward the temple, steady and slow.' },
    { id: 'under-eye', name: 'Under the eyes', seconds: 40, minSeconds: 0, cue: 'Use the small curved edge, very light, from the inner corner out along the bone.' },
    { id: 'brow', name: 'Brow', seconds: 40, minSeconds: 0, cue: 'Sweep from between the brows out to the temple, along the bone under the arch.' },
    { id: 'forehead', name: 'Forehead', seconds: 40, minSeconds: 15, cue: 'Stroke from the centre of the brows up to the hairline, one hand holding the skin steady.' },
    { id: 'finish', name: 'Finish', seconds: 10, minSeconds: 0, cue: 'Rest your palms on your cheeks, close your eyes and breathe out.' },
  ] as GuaShaZone[],
  safety: [
    'Keep the pressure light. If the skin turns more than faintly pink or anything hurts, ease off or stop.',
    'Skip broken, sunburned or inflamed skin, and any area with a fresh procedure or an active breakout.',
    'This is a skin ritual and not a treatment. If you are pregnant, on blood thinners or unsure, ask your doctor first.',
  ] as [string, string, string],
};
