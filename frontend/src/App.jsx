
import React, { useEffect, useState } from 'react'
import {
  ShieldCheck,
  LayoutDashboard,
  FileWarning,
  BrainCircuit,
  Search,
  Plus,
  Activity,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { api } from './api'

const initialIncident = {
  incident_id: `INC-${String(Date.now()).slice(-5)}`,
  location: 'Warehouse B - Zone 3',
  equipment: 'Forklift F-07',
  shift: 'Evening',
  category: 'Pedestrian Near-Miss',
  condition: 'Obstructed visibility',
  description: '',
  severity: 'High'
}

export default function App() {
  const [page, setPage] = useState('Overview')
  const [health, setHealth] = useState(null)
  const [stats, setStats] = useState(null)
  const [incidents, setIncidents] = useState([])
  const [question, setQuestion] = useState(
    'Have we experienced similar forklift and pedestrian near-misses, and what happened after previous corrective actions?'
  )
  const [investigation, setInvestigation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState(initialIncident)
  const [actions, setActions] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [actionForm, setActionForm] = useState({
    action_id: `ACT-${String(Date.now()).slice(-5)}`,
    incident_id: '',
    action: ''
  })

  async function refresh() {
    try {
      const [h, s, i, a, an] = await Promise.all([
        api.health(), api.dashboard(), api.incidents(), api.actions(), api.analytics()
      ])
      setHealth(h)
      setStats(s)
      setIncidents(i)
      setActions(a)
      setAnalytics(an)
    } catch (e) {
      setNotice(e.message)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  async function submitIncident(e) {
    e.preventDefault()
    setLoading(true)
    setNotice('')

    try {
      const result = await api.createIncident(form)

      setNotice(`Incident saved. Hindsight status: ${result.memory_status}`)
      setForm({
        ...initialIncident,
        incident_id: `INC-${String(Date.now()).slice(-5)}`
      })

      await refresh()
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function submitAction(e) {
    e.preventDefault()
    setLoading(true)
    setNotice('')
    try {
      const result = await api.createAction(actionForm)
      setNotice(`Corrective action ${result.action_id} saved. Hindsight status: ${result.memory_status}`)
      setActionForm({
        action_id: `ACT-${String(Date.now()).slice(-5)}`,
        incident_id: '',
        action: ''
      })
      await refresh()
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function runInvestigation(e) {
    e.preventDefault()
    setLoading(true)
    setNotice('SENTINEL is recalling historical memories…')

    try {
      const result = await api.investigate({ question })
      setInvestigation(result)
      setNotice('Investigation completed.')
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function setupMemory() {
    setLoading(true)
    setNotice('Connecting to Hindsight Cloud…')

    try {
      const r = await api.setupMemory()
      setNotice(`Memory bank created: ${r.bank_id}`)
      await refresh()
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  const nav = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Incidents', icon: FileWarning },
    { name: 'Investigation', icon: Search },
    { name: 'Memory Observatory', icon: BrainCircuit },
    { name: 'Corrective Actions', icon: CheckCircle2 },
    { name: 'Analytics', icon: Activity }
  ]

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={21} />
          </div>
          <div>
            <b>SENTINEL</b>
            <small>NEAR-MISS INTELLIGENCE</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        {nav.map(n => (
          <button
            key={n.name}
            className={`nav-item ${page === n.name ? 'active' : ''}`}
            onClick={() => setPage(n.name)}
          >
            <n.icon size={17} />
            {n.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="live-dot" />
          Prototype environment
          <span>v0.1</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">
              WAREHOUSE SAFETY / INTELLIGENCE
            </span>
            <h1>{page}</h1>
          </div>

          <button
            className="icon-button"
            onClick={refresh}
            title="Refresh"
          >
            <RefreshCw size={17} />
          </button>
        </header>

        {notice && <div className="notice">{notice}</div>}

        {/* OVERVIEW */}

        {page === 'Overview' && (
          <section>
            <div className="hero">
              <div>
                <div className="eyebrow green">
                  PERSISTENT MEMORY ENABLED WORKFLOW
                </div>

                <h2>
                  Learn from every
                  <br />
                  <em>near-miss.</em>
                </h2>

                <p>
                  SENTINEL connects incident history, corrective actions
                  and follow-up evidence to help safety teams investigate
                  recurring patterns.
                </p>

                <button
                  className="primary"
                  onClick={() => setPage('Investigation')}
                >
                  Start an investigation
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="hero-art">
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />

                <div className="core">
                  <ShieldCheck size={42} />
                </div>

                <div className="orbit-node node-a">INC</div>
                <div className="orbit-node node-b">MEM</div>
                <div className="orbit-node node-c">ACT</div>
              </div>
            </div>

            <div className="stat-grid">
              <Stat
                label="Recorded incidents"
                value={stats?.total_incidents ?? '—'}
                icon={<FileWarning />}
              />

              <Stat
                label="High-severity reports"
                value={stats?.high_severity ?? '—'}
                icon={<AlertTriangle />}
              />

              <Stat
                label="Open actions"
                value={stats?.open_actions ?? '—'}
                icon={<Activity />}
              />

              <Stat
                label="Completed actions"
                value={stats?.completed_actions ?? '—'}
                icon={<CheckCircle2 />}
              />
            </div>

            <div className="section-heading">
              <div>
                <h3>Recent incident reports</h3>
                <p>
                  Structured records from the local incident database
                </p>
              </div>

              <button
                className="text-button"
                onClick={() => setPage('Incidents')}
              >
                View all <ArrowUpRight size={14} />
              </button>
            </div>

            <IncidentTable incidents={stats?.recent_incidents || []} />
          </section>
        )}

        {/* INCIDENTS */}

        {page === 'Incidents' && (
          <section className="two-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Report a near-miss</h3>
                  <p>Submit a structured incident record.</p>
                </div>
                <Plus size={18} />
              </div>

              <form onSubmit={submitIncident} className="form">
                <Field label="Incident ID">
                  <input
                    value={form.incident_id}
                    onChange={e =>
                      setForm({ ...form, incident_id: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Location">
                  <input
                    value={form.location}
                    onChange={e =>
                      setForm({ ...form, location: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Equipment">
                  <input
                    value={form.equipment}
                    onChange={e =>
                      setForm({ ...form, equipment: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Shift">
                  <select
                    value={form.shift}
                    onChange={e =>
                      setForm({ ...form, shift: e.target.value })
                    }
                  >
                    <option>Morning</option>
                    <option>Evening</option>
                    <option>Night</option>
                  </select>
                </Field>

                <Field label="Category">
                  <input
                    value={form.category}
                    onChange={e =>
                      setForm({ ...form, category: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Condition">
                  <input
                    value={form.condition}
                    onChange={e =>
                      setForm({ ...form, condition: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Severity">
                  <select
                    value={form.severity}
                    onChange={e =>
                      setForm({ ...form, severity: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Critical</option>
                  </select>
                </Field>

                <Field label="What happened?">
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={e =>
                      setForm({ ...form, description: e.target.value })
                    }
                    required
                    placeholder="Describe the observed event and conditions…"
                  />
                </Field>

                <button className="primary full" disabled={loading}>
                  Save incident & retain memory
                </button>
              </form>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Incident history</h3>
                  <p>
                    {incidents.length} records in local database
                  </p>
                </div>
              </div>

              <IncidentTable incidents={incidents} />
            </div>
          </section>
        )}

        {/* INVESTIGATION */}

        {page === 'Investigation' && (
          <section className="investigation-layout">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Ask SENTINEL</h3>
                  <p>Investigate patterns using historical memory.</p>
                </div>
                <BrainCircuit size={19} />
              </div>

              <form onSubmit={runInvestigation} className="form">
                <Field label="Investigation question">
                  <textarea
                    rows="5"
                    value={question}
                    onChange={e => setQuestion(e.target.value)}
                  />
                </Field>

                <button className="primary full" disabled={loading}>
                  Recall & investigate <Search size={16} />
                </button>
              </form>

              <div className="hint">
                The agent retrieves relevant memories from Hindsight Cloud
                and reflects over them. Verify all evidence before acting.
              </div>
            </div>

            <div className="panel result-panel">
              <div className="panel-head">
                <div>
                  <h3>Investigation findings</h3>
                  <p>Evidence-backed response</p>
                </div>
                <span className="tag">ADVISORY</span>
              </div>

              {investigation ? (
                <>
                  <div className="answer">
                    <ReactMarkdown>
                      {investigation.answer || ''}
                    </ReactMarkdown>
                  </div>

                  <div className="evidence-title">
                    RECALLED MEMORY RESULTS (
                    {investigation.memory_results?.length || 0})
                  </div>

                  {(investigation.memory_results || []).map((m, i) => (
                    <div className="memory-item" key={m.id || i}>
                      <span>MEMORY {i + 1} · {(m.reliability || 'unclassified').replace('_', ' ').toUpperCase()}</span>
                      <p>{m.text}</p>
                      {m.reliability_reasons?.map((reason, ri) => <small key={ri} style={{display:'block',color:'#a9bacb',marginTop:5}}>{reason}</small>)}
                    </div>
                  ))}
                </>
              ) : (
                <div className="empty">
                  <BrainCircuit size={34} />
                  <b>No investigation yet</b>
                  <span>
                    Ask a question to retrieve relevant incident history.
                  </span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* MEMORY OBSERVATORY */}

        {page === 'Memory Observatory' && (
          <section>
            <div className="hero compact">
              <div>
                <div className="eyebrow green">HINDSIGHT CLOUD</div>

                <h2>
                  Memory is the
                  <br />
                  <em>learning layer.</em>
                </h2>

                <p>
                  Explore historical knowledge retrieved by SENTINEL
                  and understand how memory supports incident investigations.
                </p>
              </div>

              <div className="memory-symbol">
                <BrainCircuit size={62} />
              </div>
            </div>

            <div className="stat-grid three">
              <Stat
                label="Memory provider"
                value="Hindsight"
                icon={<BrainCircuit />}
              />

              <Stat
                label="Bank ID"
                value="sentinel-warehouse-demo"
                icon={<ShieldCheck />}
              />

              <Stat
                label="Latest recalled memories"
                value={investigation?.memory_results?.length || 0}
                icon={<Activity />}
              />
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Memory operations</h3>
                  <p>
                    Real SDK operations, not a simulated memory counter.
                  </p>
                </div>

                <span
                  className={`tag ${
                    health?.hindsight_configured ? 'good' : 'warn'
                  }`}
                >
                  {health?.hindsight_configured
                    ? 'KEY CONFIGURED'
                    : 'KEY MISSING'}
                </span>
              </div>

              <div className="operation-grid">
                <Operation
                  title="RETAIN"
                  desc="Store incident reports, actions and follow-up outcomes."
                />

                <Operation
                  title="RECALL"
                  desc="Retrieve related memories using a natural-language query."
                />

                <Operation
                  title="REFLECT"
                  desc="Synthesize a response grounded in remembered information."
                />
              </div>

              <button
                className="secondary"
                onClick={setupMemory}
                disabled={loading}
              >
                Create / initialize memory bank
              </button>
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-head">
                <div>
                  <h3>Latest recalled memories</h3>
                  <p>
                    Historical information retrieved during the latest
                    investigation.
                  </p>
                </div>

                <span className="tag good">HINDSIGHT RECALL</span>
              </div>

              {investigation?.memory_results?.length > 0 ? (
                investigation.memory_results.map((m, i) => (
                  <div className="memory-item" key={m.id || i}>
                    <span>
                      MEMORY {i + 1} · {(m.type || 'HISTORICAL RECORD').toUpperCase()} · {(m.reliability || 'unclassified').replace('_', ' ').toUpperCase()}
                    </span>
                    <p>{m.text}</p>
                    {m.reliability_reasons?.map((reason, ri) => <small key={ri} style={{display:'block',color:'#a9bacb',marginTop:5}}>{reason}</small>)}

                    <small style={{ color: '#71869a' }}>
                      Retrieved from Hindsight · Requires evidence verification
                    </small>
                  </div>
                ))
              ) : (
                <div className="empty">
                  <BrainCircuit size={34} />

                  <b>No recalled memories yet</b>

                  <span>
                    Run an investigation to retrieve relevant historical
                    information from Hindsight.
                  </span>
                </div>
              )}
            </div>

            <div className="notice" style={{ marginTop: 16 }}>
              Hindsight memories provide historical context. Retrieved
              information must be checked against authoritative incident
              records before safety decisions are made.
            </div>
          </section>
        )}


        {/* CORRECTIVE ACTIONS */}
        {page === 'Corrective Actions' && (
          <section>
            <div className="section-heading">
              <div><h3>Corrective action lifecycle</h3><p>Record implementation evidence separately from independent verification.</p></div>
              <button className="secondary" onClick={refresh}><RefreshCw size={15}/> Refresh records</button>
            </div>
            <div className="notice">A submitted implementation statement is human-reported evidence, not independent verification. Verification is a separate human-recorded check; this prototype does not independently inspect the physical workplace.</div>
            <div className="panel" style={{marginTop:14}}>
              <div className="panel-head">
                <div><h3>Propose a corrective action</h3><p>Link each action to one existing incident record.</p></div>
                <Plus size={18}/>
              </div>
              <form className="form" onSubmit={submitAction}>
                <Field label="Action ID">
                  <input value={actionForm.action_id} onChange={e=>setActionForm({...actionForm, action_id:e.target.value})} required minLength="3" maxLength="40"/>
                </Field>
                <Field label="Related incident">
                  <select value={actionForm.incident_id} onChange={e=>setActionForm({...actionForm, incident_id:e.target.value})} required>
                    <option value="">Select an incident…</option>
                    {incidents.map(item=><option key={item.incident_id} value={item.incident_id}>{item.incident_id} · {item.location} · {item.severity}</option>)}
                  </select>
                </Field>
                <Field label="Proposed action">
                  <textarea rows="3" value={actionForm.action} onChange={e=>setActionForm({...actionForm, action:e.target.value})} required minLength="5" placeholder="Describe the proposed control or corrective measure…"/>
                </Field>
                <button className="primary" disabled={loading || !incidents.length}>Save proposed action</button>
              </form>
            </div>
            {actions.length ? actions.map(action => (
              <ActionCard key={action.action_id} action={action} onSaved={refresh} />
            )) : <div className="panel empty"><CheckCircle2 size={32}/><b>No corrective actions recorded</b><span>Actions created through the backend will appear here.</span></div>}
          </section>
        )}

        {/* ANALYTICS */}
        {page === 'Analytics' && (
          <section>
            <div className="section-heading">
              <div><h3>Safety analytics</h3><p>Descriptive counts from the local incident and corrective-action database.</p></div>
              <button className="secondary" onClick={refresh}><RefreshCw size={15}/> Refresh</button>
            </div>
            <div className="stat-grid">
              <Stat label="Total incidents" value={analytics?.total_incidents ?? '—'} icon={<FileWarning/>}/>
              <Stat label="Proposed actions" value={analytics?.actions_by_status?.proposed ?? '—'} icon={<Activity/>}/>
              <Stat label="Implemented actions" value={analytics?.actions_by_status?.implemented ?? '—'} icon={<CheckCircle2/>}/>
              <Stat label="Verified actions" value={analytics?.actions_by_status?.verified ?? '—'} icon={<ShieldCheck/>}/>
            </div>
            <div className="two-col analytics-grid">
              <Breakdown title="Incidents by severity" rows={analytics?.by_severity}/>
              <Breakdown title="Incidents by location" rows={analytics?.by_location}/>
              <Breakdown title="Reported conditions" rows={analytics?.by_condition}/>
              <Breakdown title="Equipment involved" rows={analytics?.by_equipment}/>
            </div>
            <div className="panel" style={{marginTop:16}}>
              <h3>Effectiveness records</h3>
              <div className="stat-grid">
                {Object.entries(analytics?.effectiveness || {}).map(([k,v]) => <Stat key={k} label={k} value={v} icon={<Activity/>}/>)}
              </div>
              <p className="hint">{analytics?.note || 'Counts are descriptive only.'}</p>
            </div>
          </section>
        )}

        <footer>
          S E N T I N E L
          <span>
            Prototype only · Human review required for safety decisions
          </span>
        </footer>
      </main>
    </div>
  )
}


function ActionCard({ action, onSaved }) {
  const [implementation, setImplementation] = useState('')
  const [verification, setVerification] = useState('')
  const [recordedBy, setRecordedBy] = useState('Human reviewer')
  const [verifiedBy, setVerifiedBy] = useState('')
  const [outcomeText, setOutcomeText] = useState('')
  const [effectiveness, setEffectiveness] = useState('unknown')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const evidence = action.implementation_evidence || []
  const hasImplementation = evidence.some(x => x.event_type === 'implemented')
  const hasVerification = evidence.some(x => x.event_type === 'verified')
  async function submit(kind) {
    if (kind === 'outcome') {
      if (outcomeText.trim().length < 10) { setMessage('Please enter at least 10 characters of follow-up evidence.'); return }
      setBusy(true); setMessage('')
      try {
        await api.recordOutcome(action.action_id, { outcome: outcomeText.trim(), effectiveness })
        setMessage('Follow-up outcome saved. Effectiveness is recorded as a human assessment, not a proven causal result.')
        setOutcomeText('')
        await onSaved()
      } catch (e) { setMessage(e.message) }
      finally { setBusy(false) }
      return
    }
    const value = kind === 'implementation' ? implementation : verification
    if (value.trim().length < 10) { setMessage('Please enter at least 10 characters of evidence.'); return }
    setBusy(true); setMessage('')
    try {
      const body = {
        evidence: value.trim(),
        recorded_by: kind === 'implementation'
          ? (recordedBy.trim() || 'Human reviewer')
          : (verifiedBy.trim() || 'Verifier not named')
      }
      if (kind === 'implementation') await api.recordImplementation(action.action_id, body)
      else await api.verifyImplementation(action.action_id, body)
      setMessage(kind === 'implementation' ? 'Implementation evidence saved. Verification is still separate.' : 'Verification evidence saved.')
      setImplementation(''); setVerification('')
      await onSaved()
    } catch (e) { setMessage(e.message) }
    finally { setBusy(false) }
  }
  return (
    <div className="panel action-card" style={{marginTop:14}}>
      <div className="panel-head">
        <div><h3>{action.action_id}</h3><p>Related incident: {action.incident_id}</p></div>
        <span className={`tag ${hasVerification ? 'good' : hasImplementation ? 'warn' : ''}`}>{hasVerification ? 'VERIFIED' : hasImplementation ? 'IMPLEMENTED · AWAITING VERIFICATION' : 'PROPOSED'}</span>
      </div>
      <p>{action.action}</p>
      <div className="evidence-title">EVIDENCE HISTORY ({evidence.length})</div>
      {evidence.length ? evidence.map((item, i) => (
        <div className="memory-item" key={`${item.event_type}-${i}`}>
          <span>{item.event_type.toUpperCase()} · {item.recorded_by || 'Reviewer'}</span>
          <p>{item.evidence}</p>
          <small>{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</small>
        </div>
      )) : <p className="hint">No implementation or verification evidence recorded.</p>}
      {!hasImplementation && (
        <div className="form">
          <Field label="Implementation evidence (what was physically done?)"><textarea rows="3" value={implementation} onChange={e=>setImplementation(e.target.value)} placeholder="Describe the work completed and observable evidence…"/></Field>
          <Field label="Recorded by"><input value={recordedBy} onChange={e=>setRecordedBy(e.target.value)}/></Field>
          <button className="primary" disabled={busy} onClick={()=>submit('implementation')}>Record implementation evidence</button>
        </div>
      )}
      {hasImplementation && !hasVerification && (
        <div className="form">
          <Field label="Verifier name / role"><input value={verifiedBy} onChange={e=>setVerifiedBy(e.target.value)} placeholder="Name or role of the person who checked"/></Field>
          <Field label="Verification evidence"><textarea rows="3" value={verification} onChange={e=>setVerification(e.target.value)} placeholder="Describe what was checked, where, and what was observed…"/></Field>
          <p className="hint">This records a human verification statement. SENTINEL does not independently validate the physical installation.</p>
          <button className="secondary" disabled={busy} onClick={()=>submit('verification')}>Submit verification</button>
        </div>
      )}
      {hasVerification && (
        <div className="form">
          <p className="hint">Verification evidence exists. Record follow-up observations separately; the effectiveness label is a human assessment and does not prove causation.</p>
          <Field label="Follow-up outcome evidence"><textarea rows="3" value={outcomeText} onChange={e=>setOutcomeText(e.target.value)} placeholder="What was observed during follow-up? Include date, scope, and evidence…"/></Field>
          <Field label="Human effectiveness assessment">
            <select value={effectiveness} onChange={e=>setEffectiveness(e.target.value)}>
              <option value="unknown">Unknown</option>
              <option value="effective">Effective</option>
              <option value="ineffective">Ineffective</option>
              <option value="inconclusive">Inconclusive</option>
            </select>
          </Field>
          <button className="secondary" disabled={busy} onClick={()=>submit('outcome')}>Save follow-up assessment</button>
        </div>
      )}
      {message && <div className="notice">{message}</div>}
      {action.outcome && <p className="hint">Latest outcome: {action.outcome} · Effectiveness assessment: {action.effectiveness || 'unknown'}</p>}
    </div>
  )
}

function Breakdown({ title, rows = [] }) {
  const max = Math.max(1, ...rows.map(x => Number(x.count) || 0))
  return (
    <div className="panel">
      <h3>{title}</h3>
      {rows.length ? rows.map(row => (
        <div key={row.label} style={{marginTop:14}}>
          <div style={{display:'flex',justifyContent:'space-between',gap:12,fontSize:13,marginBottom:6}}><span>{row.label}</span><b>{row.count}</b></div>
          <div style={{height:7,background:'rgba(130,150,170,.16)',borderRadius:20,overflow:'hidden'}}>
            <div style={{height:'100%',width:`${(row.count/max)*100}%`,background:'var(--accent, #63d6a4)',borderRadius:20}}/>
          </div>
        </div>
      )) : <p className="hint">No records available.</p>}
    </div>
  )
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <strong>{value}</strong>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function Operation({ title, desc }) {
  return (
    <div className="operation">
      <b>{title}</b>
      <p>{desc}</p>
    </div>
  )
}

function IncidentTable({ incidents }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>INCIDENT</th>
            <th>LOCATION</th>
            <th>EQUIPMENT</th>
            <th>SEVERITY</th>
          </tr>
        </thead>

        <tbody>
          {incidents.length ? (
            incidents.map(i => (
              <tr key={i.incident_id}>
                <td>
                  <b>{i.incident_id}</b>
                  <small>{i.category}</small>
                </td>

                <td>{i.location}</td>
                <td>{i.equipment}</td>

                <td>
                  <span
                    className={`severity ${(i.severity || '').toLowerCase()}`}
                  >
                    {i.severity}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="empty-cell">
                No incidents yet. Add your first report.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
