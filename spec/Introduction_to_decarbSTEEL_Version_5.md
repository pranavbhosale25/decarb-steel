# Introduction to decarbSTEEL Version 5

The Decarbonizing Steelmaking TechnoEconomic EvaLuation (decarbSTEEL) tool is an open-source, Excel-based techno-economic model designed to evaluate the cost and carbon-dioxide (CO2) emissions impacts of current and emerging steel production pathways. Open source and highly customizable, decarbSTEEL is intended to support researchers, industry practitioners, and policymakers in exploring how decarbonization strategies, and design decisions within them, impact production costs and emissions under different scenarios.

**Suggested Citation:**

> Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024). decarbSTEEL (Decarbonizing Steelmaking TechnoEconomic Evaluation) Tool Version 5. Carnegie Mellon University. https://doi.org/10.1184/R1/27119169.v5

---

## Modeled Steelmaking Pathways

decarbSTEEL Version 5 evaluates seven major steelmaking pathways, each represented as a distinct process configuration with additional sub-pathway variants to capture the effects of design decisions and decarbonization strategies.

### (1) Conventional Blast Furnace (BF) - Basic Oxygen Furnace (BOF)

Conventional BF-BOF steelmaking, modeled after North American operations (i.e., higher reliance on pellets relative to sinter, some pulverized coal injection (PCI) and natural gas injection, and relatively high scrap rate in the BOF).

### (2) Conventional BF-BOF with Carbon Capture and Sequestration (BF(CCS)-BOF)

Carbon capture and sequestration applied to the blast furnace top gas. Note that the current CCS implementation is likely optimistic. The model incorporates a CO2 transportation fee and electricity requirement using literature values for CCS on a natural gas-based DRI plant. We assume that the electricity consumption and capital costs for the carbon capture scale linearly as a function of CO2 captured, and currently do not account for the different off-gas composition of the blast furnace and DRI.

Users can adjust the amount of the blast furnace off gas undergoing capture (i.e., the percent of blast furnace gas fed into the carbon capture unit) using **Cell B38** and the CO2 capture rate (i.e., the percent of CO2 captured from the feed stream) using **Cell B37**. The baseline assumption is that 60% of the blast furnace gas is undergoing capture, and that 90% of the CO2 is captured from that stream.

### (3) Near-term Decarbonization Options of the Blast Furnace (BF(Scrap, DRI, H2)-BOF)

Near-term decarbonization options for the blast furnace, including alternative burden in the blast furnace and hydrogen injection. For each of the near-term decarbonization options, a mass balance model was used to calculate the maximum allowable alternative burden or hydrogen input while meeting the required top gas temperature, thermal and chemical energy, adiabatic flame temperature, and minimum coke rate. Regression analysis is used to inform additional inputs including coke consumption, limestone, and oxygen injection (sheet '9. BF Operational Constraints'). The near-term decarbonization options include:

**(a) BF(Scrap)-BOF:** Scrap is charged into the blast furnace, impacting the coke rate and the consumption of pellets and fluxes, while natural gas injection, PCI, sinter and lump ore rates remain unchanged. The model defaults to the maximum amount of scrap that can be charged in the burden while still meeting the minimum coke rate, though users can modify this assumption in **cell B33** of 'Model Inputs & Outputs.' If the scrap rate is below the maximum allowable amount, users can set **Cell B36** of 'Model Inputs & Outputs' to model supplementary hydrogen injection into the blast furnace, where the maximum amount of hydrogen is injected while still maintaining a thermal and chemical energy (TCE) ≥ 1.

**(b) BF(DRI)-BOF:** Direct reduced iron (DRI) is charged into the blast furnace. As with the BF(scrap)-BOF pathway, the coke rate, pellet rate and flux consumption in the blast furnace are impacted, while the PCI, natural gas, sinter and lump ore rates are unchanged. The model again defaults to the maximum allowable DRI rate that still meets the minimum coke requirements, and can be modified in **Cell B34** of 'Model Inputs & Outputs.' The BF(DRI)-BOF pathway also responds to **Cell B36**, which controls whether or not to include supplementary hydrogen injection for both the BF(Scrap)-BOF and the BF(Scrap)-DRI pathways. The type of DRI charged into the blast furnace can be modified using 'Model Inputs & Outputs' **Cell B35** (see Steelmaking Pathway 6).

**(c) BF(H2)-BOF:** Hydrogen (H2) injection into the blast furnace to reduce coke consumption. The maximum amount of hydrogen is injected into the blast furnace, while still maintaining a thermal and chemical energy (TCE) ≥ 1. Users can explore the impact of different hydrogen production pathways using cells B68–B76.

> The BF-BOF and BF(CCS)-BOF pathways were included in decarbSTEEL v4, while the BF(Scrap)-BOF, BF(DRI)-BOF and BF(H2)-BOF pathways are additions in v5. The capital costs for the capture equipment on the BF(CCS)-BOF are also new additions to v5.

### (4) Scrap-based Electric Arc Furnace (EAF)

Secondary steelmaking using 100% scrap charge (Scrap-EAF). The scrap steel is assumed to be 94%mass Fe and 1%mass SiO2, though users may adjust these assumptions directly in **cells B27 and B28** of the 'Model Inputs & Outputs' sheet. The final liquid steel composition for all pathways is assumed to be 99.9%mass Fe and 0.1%mass C ('Model Inputs & Outputs' **Cell B26**). We use a mass balance to calculate the amount of scrap and carbon addition required per ton of liquid steel, assuming the total carbon input to the EAF is 3%mass C per ton of liquid steel (tLS), excluding natural gas. We assume the EAF is operated to achieve a B3 slag basicity ratio of 1.5, adding burnt lime and doloma as needed. We use an energy balance, including a slag enthalpy model, to calculate the electricity requirement per tLS, and use the production weighted average electricity intensity from the Association of Iron and Steel Technology (AIST) EAF Roundup to apply a fixed heat loss adjustment to all EAF energy balances. The detailed EAF mass and energy balances are found in sheet '12. EAF Mass & Energy Balance.'

### (5) Pig Iron-based Electric Arc Furnace (EAF)

EAF operation fed with pig iron in addition to scrap steel. The default assumption is that the EAF is fed with 20%mass pig iron and 80%mass scrap, though users can adjust this assumption using 'Model Inputs & Outputs' **Cell B65**. We treat pig iron as room temperature hot metal from the conventional blast furnace process, and assume that the pig iron has the same composition as the hot metal leaving the electric smelting furnace (ESF).

### (6) Direct Reduced Iron (DRI) - Electric Arc Furnace (EAF)

Production of direct reduced iron (DRI), followed by melting and refining in an electric arc furnace (EAF). We use mass balances on the iron (Fe), carbon (C), and inert gangue material to calculate the amount of DRI required to produce one ton of liquid steel. The shaft furnace is assumed to achieve 94% metallization (adjustable in 'Model Inputs & Outputs' **Cell B41**), with all remaining iron present as wüstite (FeO). The produced DRI includes 2%mass C ('Model Inputs & Outputs' **Cell B42**). These assumptions define a consistent framework for DRI production across all modeled pathways. There are four distinct DRI production configurations:

**(a) NG-DRI-EAF:** Natural gas-based DRI, modeled using industry reported values for a Midrex shaft furnace.

**(b) NG(CCS)-DRI-EAF:** Natural gas-based DRI with carbon capture and sequestration (CCS) applied to the off-gas using the same assumptions as the BF(CCS)-BOF pathway. The model accounts for the electricity required for CO2 capture and a fixed transportation cost, as well as the capital expenditure and operation and maintenance (O&M) costs specific to carbon capture infrastructure. We assume that there is no additional labor requirement to operate the capture technology.

**(c) H2-DRI-EAF:** Hydrogen-based DRI, eliminating fossil fuel-based CO2 emissions from the shaft furnace. The model assumes no material losses, meaning that a stoichiometric amount of hydrogen is required; however, we assume 4.75 times the stoichiometric amount of hydrogen is preheated and fed through the shaft furnace to supply the required thermal energy. This ratio can be modified in 'Model Inputs & Outputs' **Cell B48**. Users can select among three preheating methods via a dropdown in 'Model Inputs & Outputs' **Cell B46**:

  - (i) Electricity for H2 Preheating
  - (ii) Natural Gas for H2 Preheating
  - (iii) Hydrogen for H2 Preheating

A stoichiometric amount of natural gas, approximated as pure methane (CH4), is fed into the shaft furnace to carburize the DRI without producing CO2 emissions. Users can explore the impact of different hydrogen production methods on H2-DRI production, and all processes that use it, using cells B68–B76.

**(d) Flex-DRI-EAF:** Reductant-flexible DRI, capable of operating at any blend of hydrogen and natural gas. Users can define the percentage of hydrogen in the shaft furnace in 'Model Inputs & Outputs' **Cell B50**, where the default is 50% H2 in the DRI feed. The model linearly interpolates the fuel mix based on Midrex Flex industry values.

> All four DRI-EAF pathways were present in decarbSTEEL v4, originally modeled using only DR-grade pellets. In decarbSTEEL v5, users can now choose from two pellet grades — BF-grade (91.58%mass Fe) and DR-grade (95.00%mass Fe) — using 'Model Inputs & Outputs' **cells B20 and B21**. The model default is to use DR-grade pellets in DRI-EAF steelmaking and BF-grade pellets in the steelmaking pathways with a smelting furnace.

The default assumption is that the EAF is fed with 60%mass DRI and 40%mass scrap, though users may adjust this assumption directly using 'Model Inputs & Outputs' **Cell B61**. Users may also adjust whether the DRI is hot fed or cold fed into the EAF ('Model Inputs & Outputs' **Cell B62**).

Each DRI configuration described here can also be incorporated into the DRI-ESF-EAF, DRI-ESF-BOF, and BF(DRI)-BOF pathways. Note that while the BF(DRI)-BOF pathway allows DRI of either pellet grade to be charged into the burden, the blast furnace operation itself does not respond to the pellet grade or DRI composition. In other words, while the effects of pellet grade, metallization rate, carbon content, etc. influence the smelting and steelmaking processes in the DRI-EAF, DRI-ESF-EAF and DRI-ESF-BOF pathways, the blast furnace operation remains relatively constant, only responding to the amount of DRI in the burden (not the composition of the DRI).

This flexible integration of DRI into multiple pathways allows users to explore how choices made in ironmaking (e.g., fuel, pellet grade, preheating source) propagate through to final steel production under a variety of decarbonization strategies.

### (7) Direct Reduced Iron (DRI) - Electric Smelting Furnace (ESF) - Basic Oxygen Furnace (BOF)

Direct reduced iron is first melted in an Electric Smelting Furnace (ESF), specifically an open bath smelting furnace, before entering the BOF for final refining. The DRI-ESF-BOF pathway is a new addition to decarbSTEEL v5, introduced due to the increasing interest in DRI-based steelmaking pathways that can accommodate lower grade pellets.

The ESF operation is calculated using mass and energy balances, including a slag enthalpy model. We adjust the ESF operation as needed such that the composition of the hot metal leaving the ESF is constant across pellet grade and DRI composition. The default assumption is that the ESF hot metal, and BF hot metal, contain 4%mass C, though users can adjust this assumption in 'Model Inputs and Outputs' **Cell B31**. The mass percent Si in the hot metal, as well as the assumed B3 slag basicity ratio, and mass percent FeO and MgO in the ESF slag, can be changed in sheet '11. ESF Mass & Energy Balance' as desired.

The BOF operation is parameterized using North American operation, and is the same as that in the BF-BOF processes. The amount of hot metal from the ESF charged into the BOF is fixed at 80%mass. Users familiar with steelmaking processes may change BOF operational parameters in the '13. BOF Mass Balance' sheet, changing the share of hot metal in the charge in **Cell D17**. The BOF operation (e.g., burnt lime, oxygen, natural gas and electricity per tLS) do not change with the BOF charge, and it is the user's responsibility to ensure feasible BOF operation.

Users can adjust whether BF-grade or DR-grade pellets are used in the following DRI-ESF-BOF processes using 'Model Inputs & Outputs' **Cell B21**. The default is to use BF-grade pellets:

  - **(a) NG-DRI-ESF-BOF:** Natural gas-based DRI (see 6(a) for more details).
  - **(b) NG(CCS)-DRI-ESF-BOF:** Natural gas-based DRI with CCS (see 6(b) for more details).
  - **(c) H2-DRI-ESF-BOF:** Hydrogen-based DRI (see 6(c) for more details). Users can select among three preheating methods: (i) Electricity for H2 Preheating, (ii) Natural Gas for H2 Preheating, (iii) Hydrogen for H2 Preheating.
  - **(d) Flex-DRI-ESF-BOF:** Reductant-flexible DRI, capable of operating at any blend of hydrogen and natural gas (see 6(d) for more details). Users can define the percentage of hydrogen in the shaft furnace in 'Model Inputs & Outputs' **Cell B50**, where the default is 50% H2 in the DRI feed.

> The results for both the DRI-ESF-BOF and DRI-ESF-EAF pathways are calculated and displayed in the 'Exhaustive Results' sheet; however, only one of the two smelting pathways is plotted in the main figures on the 'Model Inputs & Outputs' sheet. The default is to plot the DRI-ESF-BOF pathways; however, users can adjust this using 'Model Inputs & Outputs' **Cell B53**.

### (8) Direct Reduced Iron (DRI) - Electric Smelting Furnace (ESF) - Electric Arc Furnace (EAF)

Direct reduced iron is first melted in an Electric Smelting Furnace (ESF), specifically an open bath smelting furnace, before entering an EAF for final refining. Similar to the DRI-ESF-BOF pathway, the DRI-ESF-EAF pathway is a new addition to decarbSTEEL v5, introduced due to the increasing interest in DRI-based steelmaking pathways that can accommodate lower grade pellets.

The EAF feed can be adjusted using 'Model Inputs & Outputs' **Cell B58**: the default assumption is that the EAF is fed with 60%mass hot metal from the ESF and 40%mass scrap. Note that this default assumption differs from that in the DRI-ESF-BOF pathway (80%mass hot metal) and users should take care when drawing conclusions across pathways. This reflects the greater operational flexibility of EAF steelmaking, which can accommodate a wide range of scrap charges, whereas BOF operations are far more constrained and typically cannot exceed scrap inputs on the order of 25–30%.

Because we assume that the composition of the hot metal leaving the ESF is constant across pellet grade and DRI composition, the EAF operation does not change in response to pellet grade or DRI composition.

---

## Figure 1: Main Steelmaking Pathways Covered in decarbSTEEL v5

Figure 1 illustrates how the various ironmaking and steelmaking stages modeled in decarbSTEEL v5 connect across the seven major pathways. Rather than organizing the flowchart strictly by pathway, the figure emphasizes process flow—starting with ironmaking options (e.g., BF, NG-DRI, H2-DRI) and showing how intermediate products such as hot metal or DRI feed into one of three steelmaking routes (BOF, EAF, or EAF following ESF). This structure allows users to see how multiple configurations can share upstream technologies (e.g., the same hydrogen-based DRI can be routed to an EAF, an ESF-EAF, an ESF-BOF, or a BF). Design decisions selected in the 'Model Inputs & Outputs' sheet — such as pellet grade, hydrogen preheating source, steelmaking process after smelting — determine which of these configurations are displayed in the main output figures.

**Process-flow structure (described):**

- **Iron Production stage:**
  - *Blast Furnace (BF)* — inputs: Coal, Coke, Natural Gas, Limestone, Hydrogen, Iron Ore, Scrap Steel; optional Electricity → CO2 Capture.
  - *Direct Reduction (DR)* — inputs: Electricity, Natural Gas, Hydrogen, Iron Ore; optional Electricity → CO2 Capture.
- **Intermediate:** *Smelting Furnace (ESF)* sits between iron and steel production; receives DRI; also routes Scrap Steel / Pig Iron.
- **Steel Production stage:**
  - *Basic Oxygen Furnace (BOF)* — inputs: Scrap Steel, Natural Gas, Oxygen, Fluxes → Ladle Metallurgy, Liquid Steel.
  - *Electric Arc Furnace (EAF)* — inputs: Natural Gas, Electricity, Oxygen → Ladle Metallurgy, Liquid Steel.
- BF and DR hot metal / DRI feed into BOF, EAF, or EAF-following-ESF routes.

---

## Model Structure

The decarbSTEEL tool is designed as a transparent, modular, and fully navigable Excel-based framework. Each sheet has a defined purpose and structure, with clearly labeled input cells and consistent formatting conventions to aid interpretability and user modification. An overview of key sheets is provided below.

### ReadMe

The 'ReadMe' sheet introduces the model and serves as a point of entry for first-time users. It explains the cell color scheme to help users quickly identify which elements can be adjusted: orange cells indicate user selections and inputs, light blue cells represent assumptions and default values, gray cells show propagated values that should not be edited directly, and light red cells display cost and emissions results, with bolded values indicating totals.

The tab also provides a brief overview of each sheet in the workbook and includes two visuals. First, a pathway diagram illustrating the main decarbonization pathways represented in the model. Second, a hydrogen production diagram outlining the various sourcing options included in decarbSTEEL v5.

### Model Inputs and Outputs

The 'Model Inputs & Outputs' sheet serves as the user interface and central dashboard. Here, users define pathway design parameters and operation (e.g., pellet grade, hydrogen preheating method, hydrogen production process, percent DRI in the EAF feed, etc.), input costs and emissions factors, and an optional carbon price (**Cell B6**; default is 0). These inputs directly feed into the process and cost calculation sheets, with any changes automatically reflected throughout the model. Input types include dropdown menus, toggles, and continuous values.

Results are dynamically plotted based on these selections. The first figure on the dashboard displays both costs and CO2 emissions for all selected pathways: emissions are visualized as stacked bar charts (broken out into Scope 1, Scope 2, and Scope 3), while variable and total production costs (including CAPEX, labor, and maintenance) are shown as point plots to facilitate comparison across pathways. The second figure reports emissions avoided relative to the conventional BF–BOF pathway, followed by the CO2-avoidance cost, defined as the change in production cost divided by the change in emissions.

### Exhaustive Results

The 'Exhaustive Results' sheet lists calculated cost and emissions outcomes for all the modeled steelmaking pathways included in decarbSTEEL v5 (see section Modeled Steelmaking Pathways). These include both user-selected and unplotted variants not shown on the main dashboard.

While all major process variants are represented, the sheet does not list every possible combination of operational design choices—such as electricity CO2 intensity, hydrogen sourcing strategy, or the share of DRI in EAF feed. Instead, the values in this sheet are dynamically linked to user-defined inputs in the 'Model Inputs & Outputs' sheet. As users change these inputs (e.g., selecting green electricity or adjusting the metallization rate), the cost and emissions results in the 'Exhaustive Results' sheet will update accordingly.

### Process Sheets

Sheets '1. Blast Furnace' through '5. Electric Arc Furnace' detail assumptions and calculations for each individual process step. These sheets use a standardized layout.

The gray-shaded tables summarize process inputs, including the quantity of each material or energy source required per metric ton of hot metal (tHM), DRI (tDRI) or liquid steel (tLS). Light-blue cells indicate assumptions and default values. These tables also include the unit cost and emissions factor for each material, which can be adjusted in the 'Model Inputs and Outputs' sheet as desired. The emissions factors are disaggregated into Scope 1, Scope 2 and Scope 3 emissions:

- **Scope 1** refers to direct process emissions from iron and steelmaking and on-site hydrogen production;
- **Scope 2** includes electricity-related emissions;
- **Scope 3** covers upstream emissions from material and energy inputs, including coking and other raw material processing.

The red-shaded tables display the cost and emissions outputs for each process, calculated by using the quantities and their associated unit costs and emissions inputs from the gray-shaded tables. These are expressed in $/tLS and tCO2/tLS, and feed into pathway-level results.

This layout enables a clear separation between user-controlled assumptions and calculated outputs, supporting transparency and traceability across the model.

### Production Cost

The '6. Production Cost' sheet calculates the capital expenditure costs (CAPEX), maintenance costs and labor costs associated for each process component.

All plants are assumed to have the same 2.2 million ton annual capacity, 2 million ton annual production, and 40 year lifetime. Users can adjust these default values using 'Model Inputs and Outputs' **Cells B11, B12 and B13**. We use the Chemical Engineering Plant Cost Index (CEPCI) to adjust CAPEX estimates to 2022 USD. Total capital costs are annualized evenly over the plant lifetime, and we do not apply a discount rate. We assume that capital costs scale linearly with plant size.

CAPEX for each process step scales proportionally with the required throughput of that step. For example, with default assumptions, the DRI-ESF-BOF pathway requires 0.94 tDRI/tLS, while the BF(DRI)-BOF pathway requires 0.46 tDRI/tLS: capital costs for the shaft furnace and other upstream equipment scale accordingly. Users can select low, middle, or high capital cost estimates for the blast furnace ('6. Production Cost' **Cell B30**), direct reduction shaft furnace (**Cell B31**), basic oxygen furnace (**Cell B33**), and electric arc furnace (**Cell B34**); the middle estimate is used by default. The electric smelting furnace and carbon capture unit each have a single capital cost value.

Annual maintenance costs are set to 4.5% of annualized CAPEX by default and may be adjusted in 'Model Inputs & Outputs' **Cell B3**. Labor costs are calculated separately for each process step based on pathway-specific production requirements and again scale according to the required throughput.

### Hydrogen Modeling

The '7. Hydrogen Inputs & Outputs' and '8. Hydrogen Production' sheets together define the available hydrogen sources and their associated cost and CO2 emissions intensities. Sheet 7 compiles offsite hydrogen supply options and their lower-, middle-, and upper-bound values, while Sheet 8 models onsite hydrogen production technologies, including electrolysis and SMR with and without CCS.

Users select which of these sources is applied across all relevant steelmaking processes—onsite, offsite, or combinations thereof—through the 'Model Inputs & Outputs' sheet, where they can choose the cost and emissions bound; the middle bound is applied by default. The baseline hydrogen supply is offsite electrolysis using renewable electricity with zero associated CO2 emissions. The default hydrogen price in decarbSTEEL v5 is **$5.29/kg H2** (updated from 4.68 $/kg in v4).

#### Figure 2: Main Hydrogen Production Methods Available in decarbSTEEL Version 5

**Off-Site Production:**

- Coal Gasification → Conventional Coal Gasification; + CCS (92.5% Capture)
- Steam Methane Reforming (SMR) → Conventional SMR; + CCS (82% Capture)
- Electrolysis → Renewable Electricity; Nuclear Electricity; Grid Electricity
- Geological / Stimulated Geological

**On-Site Production:**

- Methane Pyrolysis
- Steam Methane Reforming (SMR) → Conventional SMR; + CCS (52% Capture); + CCS (82% Capture)
- Electrolysis → Renewable Electricity; Grid Electricity

### BF Operational Constraints

The '9. BF Operational Constraints' sheet defines physical limits on coke rate, scrap and DRI charging, and hydrogen injection into the blast furnace. These constraints ensure thermodynamic feasibility and maintain realistic burden compositions. Conditional formatting is applied to flag infeasible input combinations—if the scrap or DRI ratio violates operational limits, the corresponding cells are highlighted. The sheet also includes reference tables showing the allowable H2 injection levels based on scrap ratios to guide users in selecting valid input values.

### Mass & Energy Balances and Enthalpy Calculations

Sheets 10–14 include detailed mass and energy balances for DRI production, ESF operation, and EAF refining, as well as a mass balance for the BOF. These sheets track Fe, C, gangue, and slag materials and provide intermediate values used in upstream process calculations. They also include enthalpy models for smelting processes, which are used to estimate energy demand and slag formation behavior.

---

## Version History

Following the initial public release of Version 5 (Nov. 6, 2025), we identified and corrected several minor referencing and emissions-factor issues:

1. The Scope 3 emissions intensity for pellets in the near-term BF decarbonization pathways (BF(Scrap), BF(DRI) and BF(H2)) had been mistakenly set to zero; it is now consistently set to 137 kg CO2/ton pellets across all relevant configurations.
2. The BF(H2)-BOF pathway now correctly accounts for the 4% mass carbon in hot metal that is subsequently oxidized in the BOF.
3. We corrected a referencing error in the BF(Scrap) configurations that had prevented the combined use of scrap charging and hydrogen injection.
4. We updated the Scope 1 emissions factor for coal from 2,593 to 2,953 kg CO2/ton coal to align with World Steel Association (WSA) values.

---

## Acknowledgements

This research was supported by the AIST Sustainable Technologies for Steel Manufacturing Grant. This material is based upon work supported by the National Science Foundation under Grant No. OISE 2230743. This material is based upon work supported by the U.S. Department of Energy's Office of Energy Efficiency and Renewable Energy (EERE) under the Industrial Efficiency & Decarbonization Office (IEDO), Award Number DE-EE0010842.

We thank our team of graduate students at Carnegie Mellon University who contributed to the development of the decarbSTEEL tool: Emily Allendorf, Sorawich (Bright) Aungsuthar, Albert Chang, En Hung, Adwait Joshi, Shashank Swaminathan, Yucheng Zhang. We are also grateful to Katherine Jordan and Nicole Zhou for contributing to the development of the decarbSTEEL model.
