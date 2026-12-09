export function HowToUsePage() {
  return (
    <main className="about how-to">
      <section className="about__hero" aria-labelledby="how-to-title">
        <p className="about__eyebrow">Getting started</p>
        <h1 id="how-to-title" className="about__title">How to Use</h1>
        <p className="about__lead">
          Configure your assumptions, compare steelmaking pathways, and save scenarios
          to revisit or share with a colleague.
        </p>
      </section>

      <section className="about__section" aria-labelledby="configure-title">
        <h2 id="configure-title">Configure your inputs</h2>
        <div className="how-to__inputs">
          <article className="about__person">
            <h3>Base inputs</h3>
            <p>
              Start with the common scenario choices: carbon price, electricity and hydrogen
              supply, pellet grade, metallic charge shares, and DRI feed conditions.
              You can keep the defaults for a first calculation, then change an assumption
              to explore its effect.
            </p>
          </article>
          <article className="about__person">
            <h3>Advanced inputs</h3>
            <p>
              Open Advanced inputs for more detailed assumptions, including material and
              energy prices, process parameters, capital-cost cases, maintenance, and
              emissions factors. The controls are grouped by topic to help you find them.
            </p>
          </article>
        </div>
        <p className="how-to__hint">
          Use the information icon beside an input to read its explanation, source information,
          and workbook location. Some values are read-only or apply only to particular pathways.
        </p>
      </section>

      <section className="about__section" aria-labelledby="calculate-title">
        <h2 id="calculate-title">Calculate and review results</h2>
        <ol>
          <li>Select <strong>View results</strong> to run the model with the current inputs.</li>
          <li>
            Explore the pathway comparison table, production-cost chart, emissions chart,
            and cost-versus-CO₂ chart. Costs are in dollars per tonne of liquid steel;
            emissions are in kilograms of CO₂ per tonne of liquid steel.
          </li>
          <li>
            After changing an input, select <strong>Recalculate</strong>. The interface marks
            existing results as out of date until you run the calculation again.
          </li>
        </ol>
        <p className="how-to__hint">
          The full table includes all 53 implemented pathway variants. Charts reflect the
          current display selections. Open <strong>Process model</strong> to inspect intermediate
          process calculations.
        </p>
      </section>

      <section className="about__section" aria-labelledby="save-title">
        <h2 id="save-title">Save and share your inputs</h2>
        <p>
          A scenario file is a saved set of model inputs. Keep it to return to your assumptions,
          or send it to a colleague so you can work from the same starting point.
        </p>
        <ol>
          <li>Configure your Base inputs and Advanced inputs on the Model tab.</li>
          <li>Select <strong>Export scenario</strong> to download the current inputs as a JSON file.</li>
          <li>Keep the file on your device, or choose to share it with a colleague.</li>
        </ol>
        <p className="how-to__hint">
          Export before closing or refreshing the page if you want to keep your inputs.
          Settings are not saved automatically.
        </p>
      </section>

      <section className="about__section" aria-labelledby="restore-title">
        <h2 id="restore-title">Restore a saved scenario</h2>
        <ol>
          <li>On the Model tab, select <strong>Import scenario</strong> and choose a decarbSTEEL JSON scenario file.</li>
          <li>
            Review the import summary. Importing replaces the current input configuration.
            Missing inputs receive model defaults; unsupported or invalid values may be
            ignored or adjusted, as reported in the summary.
          </li>
          <li>Select <strong>View results</strong> or <strong>Recalculate</strong> to calculate the imported scenario.</li>
        </ol>
        <div className="how-to__note">
          <h3>Saved inputs, not saved results</h3>
          <p>
            The file contains input settings, not charts or calculated results. You do not
            need to edit the JSON yourself. To reproduce an analysis, use the same model
            version and review any import warnings.
          </p>
        </div>
        <p className="how-to__hint">
          Imported files are read in your browser and are not uploaded to the model team.
        </p>
      </section>
    </main>
  );
}
