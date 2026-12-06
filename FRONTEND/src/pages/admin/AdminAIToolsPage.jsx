import { useState } from 'react'
import { BriefcaseBusiness, Copy, FileText, MessageSquare, RefreshCw, Sparkles } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { Badge, Button, Card, EmptyState, Input, Select, Textarea } from '../../components/ui/UI.jsx'
import { chatWithAssistant, explainProject, generateDraft, getCareerGuidance } from '../../services/ai.js'
import { normaliseError } from '../../services/http.js'
import { mapAiError } from '../../utils/ai.js'

const tools = [
  { id: 'draft', title: 'Portfolio content draft', description: 'Draft project, blog, achievement, or resume-summary content.', icon: FileText },
  { id: 'career', title: 'Career guidance', description: 'Get a draft roadmap from your goal, skills, and experience level.', icon: BriefcaseBusiness },
  { id: 'project', title: 'Project explainer', description: 'Generate an explanation for a published project and selected aspect.', icon: Sparkles },
  { id: 'chat', title: 'Portfolio assistant', description: 'Ask a question about portfolio information through the assistant endpoint.', icon: MessageSquare },
]

const draftKinds = [
  { value: 'project', label: 'Project case study' },
  { value: 'blog', label: 'Blog content' },
  { value: 'achievement', label: 'Achievement description' },
  { value: 'resume', label: 'Resume summary' },
]

const projectAspects = ['objectives', 'technologies', 'architecture', 'features']
const isMockMode = import.meta.env.VITE_USE_MOCK === 'true'

function formatCareerGuidance(data) {
  if (!data || typeof data !== 'object') return ''
  const sections = []
  if (typeof data.summary === 'string' && data.summary.trim()) sections.push(data.summary.trim())
  const recommendedTopics = Array.isArray(data.recommendedTopics)
    ? data.recommendedTopics.filter((item) => typeof item === 'string' && item.trim())
    : []
  if (recommendedTopics.length) sections.push(`Recommended topics\n${recommendedTopics.map((item) => `- ${item}`).join('\n')}`)
  const technologies = Array.isArray(data.technologies)
    ? data.technologies.filter((item) => typeof item === 'string' && item.trim())
    : []
  if (technologies.length) sections.push(`Technologies\n${technologies.map((item) => `- ${item}`).join('\n')}`)
  if (Array.isArray(data.roadmap) && data.roadmap.length) {
    const roadmap = data.roadmap
      .filter((item) => item && typeof item === 'object')
      .map((item) => [item.phase, item.description].filter((part) => typeof part === 'string' && part.trim()).join(': '))
      .filter(Boolean)
    if (roadmap.length) sections.push(`Roadmap\n${roadmap.map((item) => `- ${item}`).join('\n')}`)
  }
  return sections.join('\n\n')
}

function getResult(toolId, data) {
  if (toolId === 'draft') return typeof data?.draft === 'string' ? data.draft.trim() : ''
  if (toolId === 'career') return formatCareerGuidance(data)
  if (toolId === 'project') return typeof data?.answer === 'string' ? data.answer.trim() : ''
  if (toolId === 'chat') return typeof data?.reply === 'string' ? data.reply.trim() : ''
  return ''
}

export default function AdminAIToolsPage() {
  const { lang } = useLanguage()
  const [activeTool, setActiveTool] = useState('draft')
  const [inputs, setInputs] = useState({ kind: 'project', notes: '', goal: '', skills: '', experienceLevel: 'beginner', slug: '', aspect: 'objectives', message: '' })
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [approved, setApproved] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const [copyError, setCopyError] = useState(false)

  const setField = (field, value) => setInputs((current) => ({ ...current, [field]: value }))
  const selectTool = (toolId) => {
    setActiveTool(toolId)
    setResult('')
    setError('')
    setApproved(false)
    setCopyStatus('')
    setCopyError(false)
  }

  const generate = async (event) => {
    event?.preventDefault()
    setLoading(true)
    setError('')
    setResult('')
    setApproved(false)
    setCopyStatus('')
    setCopyError(false)
    try {
      let response
      if (activeTool === 'draft') {
        response = await generateDraft({ kind: inputs.kind, notes: inputs.notes })
      } else if (activeTool === 'career') {
        response = await getCareerGuidance({
          goal: inputs.goal,
          currentSkills: inputs.skills.split(/[\n,]/).map((skill) => skill.trim()).filter(Boolean),
          experienceLevel: inputs.experienceLevel,
          language: lang,
        })
      } else if (activeTool === 'project') {
        response = await explainProject({ slug: inputs.slug.trim(), aspect: inputs.aspect, language: lang })
      } else {
        response = await chatWithAssistant({ message: inputs.message.trim(), language: lang, history: [] })
      }

      const generated = getResult(activeTool, response.data)
      if (!generated) {
        setError('The AI service returned no result. Please retry.')
        return
      }
      setResult(generated)
    } catch (requestError) {
      setError(mapAiError(normaliseError(requestError)))
    } finally {
      setLoading(false)
    }
  }

  const copyApprovedResult = async () => {
    if (!approved || !result) return
    try {
      await navigator.clipboard.writeText(result)
      setCopyStatus('Approved draft copied. It has not been saved to your portfolio.')
      setCopyError(false)
    } catch {
      setCopyStatus('Clipboard access is unavailable. Select and copy the reviewed text manually.')
      setCopyError(true)
    }
  }

  const active = tools.find((tool) => tool.id === activeTool)
  const ActiveIcon = active.icon

  return (
    <main>
      <header>
        <h1 className="page-title">AI tools</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Use only the available AI endpoints. Results are generated drafts, not verified facts, and are never saved automatically.
        </p>
      </header>

      {isMockMode ? (
        <p role="status" className="mt-5 rounded-control border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-text">
          Development mock mode — AI results are sample data and are not generated by an AI provider.
        </p>
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(14rem,0.7fr)_minmax(0,1.3fr)]">
        <nav aria-label="Available AI tools" className="grid content-start gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {tools.map((tool) => {
            const Icon = tool.icon
            const selected = activeTool === tool.id
            return (
              <button
                key={tool.id}
                type="button"
                aria-pressed={selected}
                onClick={() => selectTool(tool.id)}
                className={`min-h-20 rounded-card border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${selected ? 'border-accent bg-accent/10' : 'border-border bg-surface hover:bg-border/30'}`}
              >
                <span className="flex items-center gap-2 font-semibold"><Icon size={18} aria-hidden="true" />{tool.title}</span>
                <span className="mt-1 block text-sm text-muted">{tool.description}</span>
              </button>
            )
          })}
        </nav>

        <section aria-labelledby="selected-tool-title" className="min-w-0">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2"><ActiveIcon size={20} aria-hidden="true" className="text-accent" /><h2 id="selected-tool-title" className="text-xl font-bold">{active.title}</h2></div>
                <p className="mt-2 text-sm text-muted">{active.description}</p>
              </div>
              <Badge tone="neutral">Draft only</Badge>
            </div>

            <form className="mt-5 space-y-4" onSubmit={generate}>
              {activeTool === 'draft' ? (
                <>
                  <Select label="Draft type" value={inputs.kind} onChange={(event) => setField('kind', event.target.value)}>
                    {draftKinds.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
                  </Select>
                  <Textarea label="Notes and verified facts" hint="Add details you have reviewed, plus audience or tone. Do not include passwords, tokens, or other secrets." required value={inputs.notes} onChange={(event) => setField('notes', event.target.value)} />
                </>
              ) : null}

              {activeTool === 'career' ? (
                <>
                  <Textarea label="Career goal" hint="Describe the role or outcome you are aiming for." required value={inputs.goal} onChange={(event) => setField('goal', event.target.value)} />
                  <Textarea label="Current skills" hint="Separate skills with commas or new lines; include only skills you can verify." value={inputs.skills} onChange={(event) => setField('skills', event.target.value)} />
                  <Select label="Experience level" value={inputs.experienceLevel} onChange={(event) => setField('experienceLevel', event.target.value)}>
                    <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
                  </Select>
                </>
              ) : null}

              {activeTool === 'project' ? (
                <>
                  <Input label="Published project slug" hint="Use the slug from an existing public project page." required value={inputs.slug} onChange={(event) => setField('slug', event.target.value)} />
                  <Select label="Project aspect" value={inputs.aspect} onChange={(event) => setField('aspect', event.target.value)}>
                    {projectAspects.map((aspect) => <option key={aspect} value={aspect}>{aspect[0].toUpperCase() + aspect.slice(1)}</option>)}
                  </Select>
                </>
              ) : null}

              {activeTool === 'chat' ? (
                <Textarea label="Question about the portfolio" hint="Ask about information already included in the portfolio. Avoid sharing sensitive or private details." required value={inputs.message} onChange={(event) => setField('message', event.target.value)} />
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" loading={loading} disabled={
                  (activeTool === 'draft' && !inputs.notes.trim()) ||
                  (activeTool === 'career' && !inputs.goal.trim()) ||
                  (activeTool === 'project' && !inputs.slug.trim()) ||
                  (activeTool === 'chat' && !inputs.message.trim())
                }>
                  {result ? <><RefreshCw size={16} aria-hidden="true" />Regenerate</> : <><Sparkles size={16} aria-hidden="true" />Generate draft</>}
                </Button>
                <p className="text-xs text-muted">Rate limits and provider availability are controlled by the service; no quota balance is available.</p>
              </div>
            </form>

            {error ? (
              <div role="alert" className="mt-5 rounded-control border border-danger/30 bg-danger/5 p-4 text-sm">
                <p>{error}</p>
                <Button className="mt-3" variant="secondary" onClick={generate} disabled={loading}>Retry</Button>
              </div>
            ) : null}

            {result ? (
              <div className="mt-6 border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">Generated result preview</h3>
                  <Badge tone="warning">AI-generated — verify before reuse</Badge>
                </div>
                <Textarea
                  label="Editable draft"
                  className="mt-3 min-h-48"
                  value={result}
                  onChange={(event) => {
                    setResult(event.target.value)
                    setApproved(false)
                    setCopyStatus('')
                    setCopyError(false)
                  }}
                />
                <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">
                  <input className="mt-1 h-4 w-4 accent-accent" type="checkbox" checked={approved} onChange={(event) => { setApproved(event.target.checked); setCopyStatus(''); setCopyError(false) }} />
                  <span>I reviewed and approve this draft for reuse. I understand it may contain inaccurate details.</span>
                </label>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button onClick={copyApprovedResult} disabled={!approved || !result.trim()}><Copy size={16} aria-hidden="true" />Copy approved draft</Button>
                  {copyStatus ? <p role={copyError ? 'alert' : 'status'} className="text-sm text-muted">{copyStatus}</p> : null}
                </div>
                <p className="mt-4 text-xs leading-5 text-muted">
                  No AI save endpoint is documented. Copying does not save changes; paste reviewed text into the relevant editor and use its save action when ready.
                </p>
              </div>
            ) : !loading && !error ? (
              <div className="mt-6 border-t border-border pt-5">
                <EmptyState title="No draft yet" description="Complete the guidance above and generate a result to review here." />
              </div>
            ) : null}
          </Card>
        </section>
      </div>
    </main>
  )
}
