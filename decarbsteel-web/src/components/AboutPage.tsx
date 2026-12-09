const graduateContributors = [
  'Emily Allendorf',
  'Sorawich (Bright) Aungsuthar',
  'Albert Chang',
  'En Hung',
  'Adwait Joshi',
  'Shashank Swaminathan',
  'Yucheng Zhang',
];

const additionalContributors = ['Katherine Jordan', 'Nicole Zhou'];

export function AboutPage() {
  return (
    <main className="about">
      <section className="about__hero" aria-labelledby="about-title">
        <p className="about__eyebrow">About the model</p>
        <h1 id="about-title" className="about__title">
          Open tools for lower-carbon steelmaking
        </h1>
        <p className="about__lead">
          decarbSTEEL (the Decarbonizing Steelmaking TechnoEconomic EvaLuation tool) is an
          open-source, customizable model for comparing the production costs and carbon-dioxide
          emissions of current and emerging steelmaking pathways.
        </p>
        <div className="about__links" aria-label="Project links">
          <a href="https://doi.org/10.1184/R1/27119169.v5" target="_blank" rel="noreferrer">
            View Version 5 dataset ↗
          </a>
          <a
            href="https://energy.cmu.edu/news/2025/05/08-decarb-steel.html"
            target="_blank"
            rel="noreferrer"
          >
            Read the CMU project story ↗
          </a>
        </div>
      </section>

      <section className="about__section about__privacy" aria-labelledby="privacy-title">
        <p className="about__eyebrow">Privacy and scenario data</p>
        <h2 id="privacy-title">Your scenario data stays in your browser</h2>
        <p>
          Calculations run locally in your browser. The decarbSTEEL application does not upload,
          collect or store your scenario inputs, imported JSON file contents or calculated results
          on the model team's servers. Exported scenario files are saved to your device;
          you decide whether to share them with anyone else.
        </p>
        <p>
          Input settings are not saved automatically when you close or refresh the page.
          Use Export scenario to keep a copy of your assumptions.
        </p>
        <p className="about__privacy-hosting">
          This statement covers model and scenario data. Website hosting and security are
          provided by Cloudflare and are subject to its{' '}
          <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">
            privacy policy
          </a>.
        </p>
      </section>

      <section className="about__section" aria-labelledby="project-team-title">
        <div className="about__section-heading">
          <p className="about__eyebrow">Project team</p>
          <h2 id="project-team-title">Faculty leads and model authors</h2>
        </div>
        <div className="about__people-grid">
          <article className="about__person">
            <p className="about__person-role">Faculty lead · Co-author</p>
            <h3>Valerie J. Karplus</h3>
            <p>
              Professor of Engineering and Public Policy and Associate Director of the Wilton E.
              Scott Institute for Energy Innovation at Carnegie Mellon University.
            </p>
          </article>
          <article className="about__person">
            <p className="about__person-role">Faculty lead · Co-author</p>
            <h3>P. Chris Pistorius</h3>
            <p>
              POSCO Professor of Materials Science and Engineering and Co-Director of the Center
              for Iron and Steelmaking Research at Carnegie Mellon University.
            </p>
          </article>
          <article className="about__person">
            <p className="about__person-role">Project manager · Co-author</p>
            <h3>Elina Hoffmann</h3>
            <p>
              Project manager and model co-author; a postdoctoral research associate in
              Engineering and Public Policy at Carnegie Mellon University during the model's
              development.
            </p>
          </article>
        </div>
      </section>

      <section className="about__section about__collaboration" aria-labelledby="collaboration-title">
        <div>
          <p className="about__eyebrow">Research collaboration</p>
          <h2 id="collaboration-title">Built across policy and steelmaking research</h2>
          <p>
            decarbSTEEL is a joint initiative of Carnegie Mellon University's Center for Iron and
            Steelmaking Research and Wilton E. Scott Institute for Energy Innovation, bringing
            together Materials Science and Engineering with Engineering and Public Policy.
          </p>
        </div>
        <div className="about__organizations">
          <a href="https://engineering.cmu.edu/cisr/" target="_blank" rel="noreferrer">
            <span>Center for Iron and Steelmaking Research</span>
            <small>CISR · Carnegie Mellon University ↗</small>
          </a>
          <a href="https://energy.cmu.edu/" target="_blank" rel="noreferrer">
            <span>Wilton E. Scott Institute for Energy Innovation</span>
            <small>Carnegie Mellon University ↗</small>
          </a>
        </div>
      </section>

      <section className="about__section" aria-labelledby="contributors-title">
        <div className="about__section-heading">
          <p className="about__eyebrow">Contributors</p>
          <h2 id="contributors-title">The people behind the model</h2>
          <p>
            The Version 5 documentation acknowledges the following people for their contributions
            to the development of decarbSTEEL.
          </p>
        </div>
        <div className="about__contributor-groups">
          <div>
            <h3>Graduate student team</h3>
            <ul className="about__name-list">
              {graduateContributors.map(name => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Additional contributors</h3>
            <ul className="about__name-list">
              {additionalContributors.map(name => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="about__section about__support" aria-labelledby="support-title">
        <div>
          <p className="about__eyebrow">Support</p>
          <h2 id="support-title">Research funding</h2>
        </div>
        <p>
          Supported by the AIST Sustainable Technologies for Steel Manufacturing Grant, the
          National Science Foundation under Grant No. OISE 2230743, and the U.S. Department of
          Energy's Industrial Efficiency &amp; Decarbonization Office under Award No.
          DE-EE0010842.
        </p>
      </section>

      <section className="about__citation" aria-labelledby="citation-title">
        <p className="about__eyebrow">Suggested citation</p>
        <h2 id="citation-title">decarbSTEEL Version 5</h2>
        <p>
          Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024).{' '}
          <em>decarbSTEEL (Decarbonizing Steelmaking TechnoEconomic Evaluation) Tool Version 5.</em>{' '}
          Carnegie Mellon University.{' '}
          <a href="https://doi.org/10.1184/R1/27119169.v5" target="_blank" rel="noreferrer">
            https://doi.org/10.1184/R1/27119169.v5
          </a>
        </p>
      </section>
    </main>
  );
}
