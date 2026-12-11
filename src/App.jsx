import { useEffect } from 'react';
import { Icon } from './components/ui.jsx';
import Classes from './screens/Classes.jsx';
import Gyms from './screens/Gyms.jsx';
import Health from './screens/Health.jsx';
import Home from './screens/Home.jsx';
import { GymsSheet, PickerSheet, ScanSheet } from './sheets/Sheets.jsx';
import { act, useStore } from './store.js';
import { Detail, Summary, Workout } from './views/Workout.jsx';

const TABS = { home: Home, classes: Classes, gyms: Gyms, health: Health };
const VIEWS = { workout: Workout, summary: Summary, detail: Detail };
const SHEETS = { scan: ScanSheet, picker: PickerSheet, gyms: GymsSheet };

function Tab({ id, label, icon, current }) {
  return (
    <button className={`tab ${current === id ? 'on' : ''}`} onClick={() => act.tab(id)} aria-current={current === id ? 'page' : undefined}>
      <Icon name={icon} /><span>{label}</span>
    </button>
  );
}

export default function App() {
  const { UI } = useStore();
  const Screen = TABS[UI.tab];
  const View = UI.view && VIEWS[UI.view];
  const SheetC = UI.sheet && SHEETS[UI.sheet];

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') act.back(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`app t-${UI.tab}`}>
      <main className="screen" key={UI.tab}><Screen /></main>
      <nav className="tabbar" aria-label="主要導覽">
        <Tab id="home" label="首頁" icon="home" current={UI.tab} />
        <Tab id="classes" label="課表" icon="cls" current={UI.tab} />
        <button className="tab scan" onClick={() => act.openScan()} aria-label="掃描：入場條碼與器材 QR"><div className="fab"><Icon name="scan" /></div></button>
        <Tab id="gyms" label="據點" icon="flag" current={UI.tab} />
        <Tab id="health" label="健康" icon="clip" current={UI.tab} />
      </nav>
      {View && <View />}
      {SheetC && <SheetC />}
      {UI.toast && <div className="toast" role="status" key={UI.toast.id}>{UI.toast.msg}</div>}
    </div>
  );
}
