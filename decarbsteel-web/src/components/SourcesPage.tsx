interface ReferenceEntry {
  readonly id: string;
  readonly citation: string;
  readonly use: string;
  readonly href: string;
  readonly linkLabel: string;
}

interface ReferenceGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly entries: readonly ReferenceEntry[];
}

const referenceGroups: readonly ReferenceGroup[] = [
  {
    id: 'model-documentation',
    title: 'Model documentation',
    description: 'Primary documentation for model structure, pathway definitions, and default assumptions.',
    entries: [
      {
        id: 'decarbsteel-v5',
        citation: 'Hoffmann, Karplus, and Pistorius. decarbSTEEL Tool Version 5. Carnegie Mellon University.',
        use: 'Model methodology, pathway definitions, and documented default assumptions.',
        href: 'https://doi.org/10.1184/R1/27119169.v5',
        linkLabel: 'Version 5 dataset and documentation',
      },
    ],
  },
  {
    id: 'academic-literature',
    title: 'Academic literature',
    description: 'Peer-reviewed studies used for process, cost, and emissions assumptions.',
    entries: [
      {
        id: 'zang-2023',
        citation: 'Zang et al. (2023).',
        use: 'Annual operations and maintenance cost as a percentage of capital expenditure.',
        href: 'https://doi.org/10.1016/j.ijggc.2023.103958',
        linkLabel: 'Journal article',
      },
      {
        id: 'rahbari-2025',
        citation: 'Rahbari et al. (2025).',
        use: 'DR-grade pellet price premium and beneficiation-related emissions assumptions.',
        href: 'https://www.sciencedirect.com/science/article/pii/S2949790624004622',
        linkLabel: 'Journal article',
      },
      {
        id: 'vogl-2018',
        citation: 'Vogl et al. (2018).',
        use: 'DRI metallization and selected capital cost assumptions.',
        href: 'https://doi.org/10.1016/j.jclepro.2018.08.279',
        linkLabel: 'Journal article',
      },
      {
        id: 'benavides-2024',
        citation: 'Benavides et al. (2024).',
        use: 'Carbon capture efficiency, energy demand, and capital cost assumptions.',
        href: 'https://www.sciencedirect.com/science/article/pii/S1750583623001330',
        linkLabel: 'Journal article',
      },
      {
        id: 'devlin-2023',
        citation: 'Devlin et al. (2023).',
        use: 'DRI shaft operating temperature used in hydrogen preheating calculations.',
        href: 'https://doi.org/10.1038/s41467-023-38123-2',
        linkLabel: 'Journal article',
      },
      {
        id: 'costa-2013',
        citation: 'Costa et al. (2013).',
        use: 'Hydrogen feed ratio and DRI reactor energy balance requirements.',
        href: 'https://doi.org/10.1016/j.jclepro.2012.07.045',
        linkLabel: 'Journal article',
      },
      {
        id: 'germeshuizen-blom-2013',
        citation: 'Germeshuizen and Blom (2013).',
        use: 'Baseline prices for coke, coal, iron ore, pellets, scrap, and fluxes.',
        href: 'https://www.sciencedirect.com/science/article/pii/S0360319913015462',
        linkLabel: 'Journal article',
      },
      {
        id: 'cavaliere-2022',
        citation: 'Cavaliere et al. (2022).',
        use: 'Soderberg electrode price and labor intensity assumptions for selected processes.',
        href: 'https://pdfs.semanticscholar.org/31e8/356f15f07ca4b908efc719770b7a5235476d.pdf',
        linkLabel: 'Publication PDF',
      },
    ],
  },
  {
    id: 'industry-sources',
    title: 'Industry sources',
    description: 'Industry data used for operating parameters, prices, and emissions accounting.',
    entries: [
      {
        id: 'midrex-flex',
        citation: 'MIDREX Flex industry values.',
        use: 'Natural gas and hydrogen consumption for reductant-flexible direct reduction.',
        href: 'https://www.midrex.com/midrex-process/midrex-flex/',
        linkLabel: 'MIDREX Flex',
      },
      {
        id: 'frc-global-2021',
        citation: 'FRC Global (2021).',
        use: 'Price range for electrodes used in electric arc and basic oxygen furnaces.',
        href: 'https://www.frcglobal.com/blog/the-costs-of-producing-steel-with-electric-arc-furnaces',
        linkLabel: 'FRC Global article',
      },
      {
        id: 'intratec-oxygen',
        citation: 'Intratec oxygen price data.',
        use: 'Industrial oxygen price assumption.',
        href: 'https://www.intratec.us/chemical-markets/oxygen-price',
        linkLabel: 'Oxygen price data',
      },
      {
        id: 'worldsteel-guide-v11',
        citation: 'World Steel Association. CO2 Data Collection User Guide, Version 11.',
        use: 'Scope 1 and Scope 3 emissions factors for fuels and steelmaking materials.',
        href: 'https://web.archive.org/web/20250409015810/https://worldsteel.org/wp-content/uploads/CO2_User_Guide_V11.pdf',
        linkLabel: 'Archived user guide',
      },
    ],
  },
  {
    id: 'government-data',
    title: 'Government and statistical data',
    description: 'United States labor, fuel, electricity, and emissions data.',
    entries: [
      {
        id: 'bls-structural-iron-steel-workers',
        citation: 'U.S. Bureau of Labor Statistics. Structural Iron and Steel Workers.',
        use: 'Annual salary and hourly wage assumptions for steel workers.',
        href: 'https://www.bls.gov/oes/current/oes472221.htm',
        linkLabel: 'Occupational employment and wage statistics',
      },
      {
        id: 'eia-henry-hub',
        citation: 'U.S. Energy Information Administration. Henry Hub Natural Gas Spot Price.',
        use: 'Natural gas price assumption.',
        href: 'https://www.eia.gov/dnav/ng/hist/rngwhhdA.htm',
        linkLabel: 'Henry Hub annual price history',
      },
      {
        id: 'eia-electricity-price',
        citation: 'U.S. Energy Information Administration. Average Price of Electricity to Ultimate Customers.',
        use: 'Industrial electricity price assumption for 2022.',
        href: 'https://www.eia.gov/electricity/annual/html/epa_02_04.html',
        linkLabel: 'Electric Power Annual table 2.4',
      },
      {
        id: 'eia-carbon-coefficients',
        citation: 'U.S. Energy Information Administration. Carbon Dioxide Emissions Coefficients.',
        use: 'Natural gas Scope 1 emissions factor.',
        href: 'https://www.eia.gov/environment/emissions/co2_vol_mass.php',
        linkLabel: 'Carbon dioxide coefficients',
      },
      {
        id: 'eia-electricity-emissions',
        citation: 'U.S. Energy Information Administration. Electricity and the Environment.',
        use: 'United States average electricity Scope 2 emissions factor for 2022.',
        href: 'https://www.eia.gov/tools/faqs/faq.php?id=74&t=11',
        linkLabel: 'Electricity emissions data',
      },
    ],
  },
];

export function SourcesPage() {
  return (
    <main className="sources-page">
      <section className="sources-page__hero" aria-labelledby="sources-title">
        <p className="about__eyebrow">Sources and references</p>
        <h1 id="sources-title" className="sources-page__title">
          Evidence behind the model
        </h1>
        <p className="sources-page__lead">
          These references support default inputs, process assumptions, prices, and emissions
          factors in decarbSTEEL Version 5. Model inputs remain editable so users can test other
          values and scenarios.
        </p>
      </section>

      <nav className="sources-page__contents" aria-label="Reference categories">
        {referenceGroups.map(group => (
          <a key={group.id} href={`#${group.id}`}>
            {group.title}
          </a>
        ))}
      </nav>

      <div className="sources-page__groups">
        {referenceGroups.map(group => (
          <section key={group.id} id={group.id} className="sources-page__group" aria-labelledby={`${group.id}-title`}>
            <div className="sources-page__group-heading">
              <h2 id={`${group.id}-title`}>{group.title}</h2>
              <p>{group.description}</p>
            </div>
            <ol className="sources-page__list">
              {group.entries.map(entry => (
                <li key={entry.id} id={entry.id} className="sources-page__entry">
                  <div>
                    <h3>{entry.citation}</h3>
                    <p>{entry.use}</p>
                  </div>
                  <a href={entry.href} target="_blank" rel="noreferrer">
                    {entry.linkLabel} ↗
                  </a>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
