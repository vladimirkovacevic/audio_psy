import { useState, useEffect } from 'react'
import { t } from '../i18n'
import LabelBadge from './LabelBadge'

const FORMATS = [
  { code: 'narrative', key: 'formatNarrative', desc: 'descriptionNarrative' },
  { code: 'soap', key: 'formatSOAP', desc: 'descriptionSOAP' },
  { code: 'dap', key: 'formatDAP', desc: 'descriptionDAP' },
  { code: 'birp', key: 'formatBIRP', desc: 'descriptionBIRP' },
  { code: 'girp', key: 'formatGIRP', desc: 'descriptionGIRP' },
  { code: 'atp', key: 'formatATP', desc: 'descriptionATP' },
]

const DEFAULT_GIRP_SECTIONS = [
  { title: 'Goals', description: 'What the client wants to achieve - short-term and long-term therapy goals' },
  { title: 'Intervention', description: 'Techniques and methods used during the session' },
  { title: 'Response', description: 'Client reaction to interventions - verbal and non-verbal' },
  { title: 'Plan', description: 'Next steps, homework, and follow-up actions' },
]

const DEFAULT_ATP_SECTIONS = [
  { title: 'Action items for next time', description: 'Concrete, actionable steps the client should take before the next session' },
  { title: 'Top 3 things to remember', description: 'The most important insights or takeaways from this session' },
  { title: 'Progress made', description: 'Progress made since the previous session, with subsections for different areas of progress' },
]

export default function Settings({ lang, summarySettings, onSave, onBack, backendUrl }) {
  const [format, setFormat] = useState(summarySettings.format || 'girp')
  const [useCustom, setUseCustom] = useState(summarySettings.useCustom || false)
  const [sections, setSections] = useState(summarySettings.sections || DEFAULT_GIRP_SECTIONS)
  const [saved, setSaved] = useState(false)
  const [labels, setLabels] = useState([])
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState('#287BCB')
  const [editingLabelId, setEditingLabelId] = useState(null)
  const [editLabelName, setEditLabelName] = useState('')
  const [editLabelColor, setEditLabelColor] = useState('#287BCB')

  useEffect(() => {
    if (!useCustom) {
      setSections(getDefaultSections(format))
    }
  }, [format, useCustom])

  useEffect(() => {
    fetchLabels()
  }, [])

  const fetchLabels = async () => {
    try {
      const response = await fetch(backendUrl + '/api/labels', {
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setLabels(data)
      }
    } catch (e) {
      console.error('Failed to load labels', e)
    }
  }

  const getDefaultSections = (fmt) => {
    switch (fmt) {
      case 'narrative':
        return [{ title: 'Summary', description: 'A narrative summary of the session in paragraph format' }]
      case 'soap':
        return [
          { title: 'Subjective', description: 'Client self-report, symptoms, and concerns' },
          { title: 'Objective', description: 'Observable data, behaviors, and clinical observations' },
          { title: 'Assessment', description: 'Clinical interpretation and diagnostic impressions' },
          { title: 'Plan', description: 'Treatment plan and next steps' },
        ]
      case 'dap':
        return [
          { title: 'Data', description: 'Session data including client statements and observations' },
          { title: 'Assessment', description: 'Clinical analysis and interpretation' },
          { title: 'Plan', description: 'Treatment plan and recommendations' },
        ]
      case 'birp':
        return [
          { title: 'Behavior', description: 'Client behaviors and presenting issues' },
          { title: 'Intervention', description: 'Therapeutic techniques applied' },
          { title: 'Response', description: 'Client response to interventions' },
          { title: 'Plan', description: 'Future treatment plan' },
        ]
      case 'girp':
      default:
        return [
          { title: 'Goals', description: 'Client goals - short-term and long-term' },
          { title: 'Intervention', description: 'Therapeutic interventions used' },
          { title: 'Response', description: 'Client response to interventions' },
          { title: 'Plan', description: 'Plan for next steps and follow-up' },
        ]
      case 'atp':
        return [
          { title: 'Action items for next time', description: 'Concrete, actionable steps the client should take before the next session' },
          { title: 'Top 3 things to remember', description: 'The most important insights or takeaways from this session' },
          { title: 'Progress made', description: 'Progress made since the previous session, with subsections for different areas of progress' },
        ]
    }
  }

  const addSection = () => {
    setSections([...sections, { title: '', description: '' }])
  }

  const removeSection = (index) => {
    setSections(sections.filter((_, i) => i !== index))
  }

  const updateSectionTitle = (index, value) => {
    const newSections = [...sections]
    newSections[index].title = value
    setSections(newSections)
  }

  const updateSectionDescription = (index, value) => {
    const newSections = [...sections]
    newSections[index].description = value
    setSections(newSections)
  }

  const generateInstructions = () => {
    if (useCustom && sections.length > 0) {
      const sectionList = sections
        .filter(s => s.title.trim())
        .map((s, i) => `${i + 1}. **${s.title}** - ${s.description}`)
        .join('\n')

      return `You are a psychologist and psychotherapist with 25 years of experience and a sharp eye for important details.

You will receive a transcript of an audio recording (in Serbian or English). Your task is to create a STRUCTURED SUMMARY using the following custom sections:

${sectionList}

CRITICAL: Write the entire response in the same language as the transcript. If the transcript is Serbian, write everything in Serbian. If English, write everything in English. Do not mix languages.

For each section, provide detailed, clinically insightful content based on the transcript. Be empathetic, professional, and clinically insightful.

Return your answer in this format:

SUMMARY:
[the structured summary with the sections above]`
    }

    const formatNames = {
      narrative: 'Narrative',
      soap: 'SOAP',
      dap: 'DAP',
      birp: 'BIRP',
      girp: 'GIRP',
      atp: 'ATP',
    }

    const sectionsText = getDefaultSections(format)
      .map(s => `- **${s.title}**: ${s.description}`)
      .join('\n')

    return `You are a psychologist and psychotherapist with 25 years of experience and a sharp eye for important details.

You will receive a transcript of an audio recording (in Serbian or English). Your task is to create a STRUCTURED SUMMARY using the ${formatNames[format]} format with these sections:

${sectionsText}

CRITICAL: Write the entire response in the same language as the transcript. If the transcript is Serbian, write everything in Serbian. If English, write everything in English. Do not mix languages.

For each section, provide detailed, clinically insightful content based on the transcript. Be empathetic, professional, and clinically insightful.

Return your answer in this format:

SUMMARY:
[the structured summary with the sections above]`
  }

  const handleSave = () => {
    const settings = {
      format,
      useCustom,
      sections,
      instructions: generateInstructions(),
    }
    localStorage.setItem('audio_psy_settings', JSON.stringify(settings))
    onSave(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReset = () => {
    setFormat('girp')
    setUseCustom(false)
    setSections(DEFAULT_GIRP_SECTIONS)
    localStorage.removeItem('audio_psy_settings')
    onSave({
      format: 'girp',
      useCustom: false,
      sections: DEFAULT_GIRP_SECTIONS,
      instructions: generateInstructions(),
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleAddLabel = async () => {
    if (!newLabelName.trim()) return
    try {
      const response = await fetch(backendUrl + '/api/labels', {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newLabelName, color: newLabelColor }),
      })
      if (response.ok) {
        const data = await response.json()
        setLabels([data, ...labels])
        setNewLabelName('')
        setNewLabelColor('#287BCB')
      }
    } catch (e) {
      console.error('Failed to create label', e)
    }
  }

  const handleUpdateLabel = async (id) => {
    if (!editLabelName.trim()) return
    try {
      const response = await fetch(`http://localhost:8000/api/labels/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: editLabelName, color: editLabelColor }),
      })
      if (response.ok) {
        const data = await response.json()
        setLabels(labels.map(l => l.id === id ? data : l))
        setEditingLabelId(null)
      }
    } catch (e) {
      console.error('Failed to update label', e)
    }
  }

  const handleDeleteLabel = async (id) => {
    if (!window.confirm('Delete this label?')) return
    try {
      const response = await fetch(`http://localhost:8000/api/labels/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        setLabels(labels.filter(l => l.id !== id))
      }
    } catch (e) {
      console.error('Failed to delete label', e)
    }
  }

  const formatNames = {
    sr: {
      narrative: 'Narrative',
      soap: 'SOAP',
      dap: 'DAP',
      birp: 'BIRP',
      girp: 'GIRP',
      atp: 'ATP',
    },
    en: {
      narrative: 'Narrative',
      soap: 'SOAP',
      dap: 'DAP',
      birp: 'BIRP',
      girp: 'GIRP',
      atp: 'ATP',
    },
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={onBack}
            className="text-psy-light hover:text-psy-blue transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold text-white">{t('settings', lang)}</h1>
        </div>

        <div className="glass-panel p-8">
          {/* Summary Format */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-white mb-4">{t('summaryFormat', lang)}</h2>
            <p className="text-slate-400 text-sm mb-4">{t('summaryFormatLabel', lang)}</p>
            <div className="space-y-2">
              {FORMATS.map((fmt) => {
                const isSelected = format === fmt.code
                return (
                  <button
                    key={fmt.code}
                    onClick={() => setFormat(fmt.code)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-psy-blue/20 border-psy-blue text-psy-light'
                        : 'bg-dark-900 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{formatNames[lang][fmt.code]}</span>
                    </div>
                    <span className="text-xs text-slate-500">{t(fmt.desc, lang)}</span>
                    {isSelected && <span className="text-psy-light">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Custom Sections */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-white">{t('customSections', lang)}</h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCustom}
                  onChange={(e) => setUseCustom(e.target.checked)}
                  className="rounded bg-dark-900 border-white/20 text-psy-blue focus:ring-psy-blue"
                />
                <span className="text-sm text-slate-300">{t('useCustom', lang)}</span>
              </label>
            </div>

            {useCustom && (
              <div className="space-y-3">
                {sections.map((section, index) => (
                  <div key={index} className="bg-dark-900/50 border border-white/5 rounded-xl p-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={t('sectionTitle', lang)}
                        value={section.title}
                        onChange={(e) => updateSectionTitle(index, e.target.value)}
                        className="w-full bg-dark-900 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:ring-psy-blue focus:border-psy-blue"
                      />
                      <button
                        onClick={() => removeSection(index)}
                        className="text-red-400 hover:text-red-300"
                        title="Remove"
                      >
                        🗑️
                      </button>
                    </div>
                    <textarea
                      placeholder={t('sectionDescription', lang)}
                      value={section.description}
                      onChange={(e) => updateSectionDescription(index, e.target.value)}
                      className="w-full bg-dark-900 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:ring-psy-blue focus:border-psy-blue"
                      rows={2}
                    />
                  </div>
                ))}
                <button
                  onClick={addSection}
                  className="text-psy-blue hover:text-psy-light text-sm flex items-center gap-1"
                >
                  + {t('addSection', lang)}
                </button>
              </div>
            )}
          </div>

          {/* Labels Management */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-white mb-4">{t('labels', lang)}</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={t('labelName', lang)}
                  value={newLabelName}
                  onChange={(e) => setNewLabelName(e.target.value)}
                  className="input-field text-sm flex-1"
                />
                <input
                  type="color"
                  value={newLabelColor}
                  onChange={(e) => setNewLabelColor(e.target.value)}
                  className="w-8 h-8 rounded-lg border-0 cursor-pointer"
                />
                <button
                  onClick={handleAddLabel}
                  className="text-psy-blue hover:text-psy-light text-sm px-3 py-2"
                >
                  {t('addLabel', lang)}
                </button>
              </div>
              {labels.length > 0 && (
                <div className="space-y-2">
                  {labels.map((label) => (
                    <div key={label.id} className="flex items-center justify-between p-3 bg-dark-900 border border-white/5 rounded-lg">
                      <div className="flex items-center gap-3">
                        <LabelBadge label={label} />
                        {editingLabelId === label.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editLabelName}
                              onChange={(e) => setEditLabelName(e.target.value)}
                              className="input-field text-sm w-32"
                            />
                            <input
                              type="color"
                              value={editLabelColor}
                              onChange={(e) => setEditLabelColor(e.target.value)}
                              className="w-8 h-8 rounded-lg border-0 cursor-pointer"
                            />
                            <button
                              onClick={() => handleUpdateLabel(label.id)}
                              className="text-xs font-medium text-psy-blue hover:text-psy-light"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingLabelId(null)}
                              className="text-xs font-medium text-slate-500 hover:text-slate-300 ml-2"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setEditLabelName(label.name)
                                setEditLabelColor(label.color)
                                setEditingLabelId(label.id)
                              }}
                              className="text-slate-400 hover:text-psy-light"
                              title="Edit"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeleteLabel(label.id)}
                              className="text-slate-400 hover:text-red-400"
                              title="Delete"
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-6 border-t border-white/10">
            <button
              onClick={handleReset}
              className="flex-1 py-3 px-6 rounded-lg text-slate-300 hover:text-white transition-colors border border-white/10"
            >
              {t('resetToDefault', lang)}
            </button>
            <button
              onClick={handleSave}
              className="flex-1 py-3 px-6 rounded-lg bg-psy-blue hover:bg-psy-light text-white font-semibold transition-colors"
            >
              {saved ? 'Sačuvano!' : t('saveSettings', lang)}
            </button>
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}
