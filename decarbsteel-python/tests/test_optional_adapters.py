"""Optional integrations are tested when installed, never required by the core."""

from __future__ import annotations

import pytest

from decarbsteel import ScenarioDefinition, run
from decarbsteel.analysis import low_mid_high


def test_pandas_table():
    pd = pytest.importorskip("pandas")
    table = run().to_dataframe()
    assert isinstance(table, pd.DataFrame)
    assert table.shape == (265, 7)
    assert not table.duplicated(["scenario_id", "pathway_id", "metric"]).any()


def test_matplotlib_sensitivity(tmp_path):
    matplotlib = pytest.importorskip("matplotlib")
    matplotlib.use("Agg")
    from decarbsteel.adapters.plotting import plot_sensitivity

    study = low_mid_high(ScenarioDefinition(), {"B6": (0, 100, 200), "B41": (0.9, 0.94, 0.98)})
    axes = plot_sensitivity(study, input_name="B6", pathway=30)
    assert len(axes.lines[0].get_xdata()) == 4
    assert list(axes.lines[0].get_xdata()) == [0, 0, 100, 200]
    image = tmp_path / "sensitivity.png"
    axes.figure.savefig(image)
    assert image.stat().st_size > 1000
