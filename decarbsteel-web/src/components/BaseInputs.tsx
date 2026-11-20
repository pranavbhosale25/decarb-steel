import type { InputState, InputValue } from '../types/inputs';
import { TIER1_INPUTS } from '../inputs/inputConfig';
import { InputControl } from './InputControl';

interface Props {
  state: InputState;
  onChange: (cell: string, value: InputValue) => void;
}

/** Renders the 15 Tier-1 inputs in a responsive two-column grid. */
export function BaseInputs({ state, onChange }: Props) {
  return (
    <div className="input-grid">
      {TIER1_INPUTS.map(spec => (
        <InputControl
          key={spec.cell}
          spec={spec}
          value={state[spec.cell]}
          onChange={onChange}
        />
      ))}
    </div>
  );
}
