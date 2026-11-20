import type { InputState, InputValue, AdvancedGroup } from '../types/inputs';
import { ADVANCED_INPUTS, ADVANCED_GROUP_ORDER } from '../inputs/inputConfig';
import { CollapsibleSection } from './CollapsibleSection';
import { InputControl } from './InputControl';

interface Props {
  state: InputState;
  onChange: (cell: string, value: InputValue) => void;
}

/** Renders advanced inputs grouped into nested collapsible accordions. */
export function AdvancedInputs({ state, onChange }: Props) {
  return (
    <div className="advanced-groups">
      {ADVANCED_GROUP_ORDER.map(group => {
        const specs = ADVANCED_INPUTS.filter(s => s.group === group);
        if (specs.length === 0) return null;
        return (
          <CollapsibleSection key={group} title={groupTitle(group, specs.length)} level={2}>
            {group === 'Carbon capture' ? (
              <p className="sheet-section__desc">
                Electricity and non-electric operating cost apply to both BF and NG-DRI capture.
                Values are per tonne of CO₂ captured. BF capture rate and off-gas share are in Base inputs.
              </p>
            ) : null}
            <div className="input-grid">
              {specs.map(spec => (
                <InputControl
                  key={spec.cell}
                  spec={spec}
                  value={state[spec.cell]}
                  onChange={onChange}
                />
              ))}
            </div>
          </CollapsibleSection>
        );
      })}
    </div>
  );
}

function groupTitle(group: AdvancedGroup, count: number): string {
  return `${group} (${count})`;
}
