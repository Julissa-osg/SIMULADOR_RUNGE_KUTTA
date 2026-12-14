import React, { useMemo, useState } from 'react';
import { OdeConfig, runSimulation } from './core/odeSolvers';
import { PROBLEM_PRESETS, ProblemPreset } from './core/presets';
import { CourseAdvantageStation } from './components/stations/CourseAdvantageStation';
import { RealProblemsStation } from './components/stations/RealProblemsStation';
import { SimulatorStation } from './components/stations/SimulatorStation';
import { StepByStepStation } from './components/stations/StepByStepStation';

type StationId = 'sim' | 'step' | 'real' | 'course';

const STATIONS: { id: StationId; num: string; label: string }[] = [
  { id: 'sim', num: '01', label: 'Simulador' },
  { id: 'step', num: '02', label: 'Paso a Paso' },
  { id: 'real', num: '03', label: 'Casos' },
  { id: 'course', num: '04', label: 'Curso' },
];

export const App: React.FC = () => {
  const [station, setStation] = useState<StationId>(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('station');
    if (s === 'step' || s === 'real' || s === 'course') return s;
    return 'sim';
  });

  const [config, setConfig] = useState<OdeConfig>(() => {
    const params = new URLSearchParams(window.location.search);
    const xfParam = params.get('xf');
    const base = { ...PROBLEM_PRESETS[0].config };
    if (xfParam && Number.isFinite(Number(xfParam)) && Number(xfParam) > base.x0) {
      base.xf = Number(xfParam);
    }
    return base;
  });

  const [selectedStepIndex, setSelectedStepIndex] = useState<number>(0);
  const [simRunNonce, setSimRunNonce] = useState<number>(1);

  const result = useMemo(() => runSimulation(config), [config]);

  const handleApplyConfig = (next: OdeConfig, triggerAutoPlay = true) => {
    setConfig(next);
    setSelectedStepIndex(0);
    if (triggerAutoPlay) {
      setSimRunNonce((n) => n + 1);
    }
  };

  const handleSelectPreset = (preset: ProblemPreset, xfOverride?: number) => {
    handleApplyConfig(
      {
        ...preset.config,
        xf: xfOverride !== undefined ? xfOverride : preset.config.xf,
      },
      true
    );
  };

  const handleLoadFromRealStation = (preset: ProblemPreset, goToStepByStep = false) => {
    handleSelectPreset(preset);
    setStation(goToStepByStep ? 'step' : 'sim');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <span className="brand-title">Runge-Kutta</span>
        </div>

        <nav className="station-nav" aria-label="Estaciones de trabajo">
          {STATIONS.map((st) => (
            <button
              key={st.id}
              type="button"
              className={`station-tab ${station === st.id ? 'active' : ''}`}
              onClick={() => setStation(st.id)}
            >
              <span className="station-num">{st.num}</span>
              <span>{st.label}</span>
            </button>
          ))}
        </nav>

        <div className="status-pill">
          <div className="status-ode" title={`d${config.depVar}/d${config.indepVar} = ${config.equationExpr}`}>
            d{config.depVar}/d{config.indepVar} = {config.equationExpr}
          </div>
          <span>h = {config.h}</span>
        </div>
      </header>

      <main className="main-workspace">
        {station === 'sim' && (
          <SimulatorStation
            config={config}
            result={result}
            selectedStepIndex={selectedStepIndex}
            autoPlayNonce={simRunNonce}
            onApplyConfig={handleApplyConfig}
            onSelectPreset={handleSelectPreset}
            onSelectStep={(idx) => setSelectedStepIndex(idx)}
            onGoToStepByStep={(idx) => {
              setSelectedStepIndex(idx);
              setStation('step');
            }}
          />
        )}

        {station === 'step' && (
          <StepByStepStation
            config={config}
            result={result}
            selectedStepIndex={selectedStepIndex}
            onSelectStep={setSelectedStepIndex}
          />
        )}

        {station === 'real' && (
          <RealProblemsStation
            activePresetId={config.id}
            onLoadPreset={handleLoadFromRealStation}
          />
        )}

        {station === 'course' && <CourseAdvantageStation />}
      </main>
    </div>
  );
};

export default App;
