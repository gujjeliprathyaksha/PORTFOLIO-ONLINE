import { useState } from 'react'
import { getCareerGuidance } from '../services/ai.js'
import { normaliseError } from '../services/http.js'
import { mapAiError } from '../utils/ai.js'
import { Badge, Button, Card, Input, Select, Textarea } from '../components/ui/UI.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

export default function CareerGuidancePage() {
  useDocumentTitle('Career guidance')
  const [goal, setGoal] = useState('')
  const [skills, setSkills] = useState([])
  const [skillInput, setSkillInput] = useState('')
  const [experience, setExperience] = useState('beginner')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [guidance, setGuidance] = useState(null)

  const addSkill = () => {
    const value = skillInput.trim()
    if (value && !skills.includes(value)) setSkills((current) => [...current, value])
    setSkillInput('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await getCareerGuidance({ goal, currentSkills: skills, experienceLevel: experience, language: localStorage.getItem('pf_lang') || 'en' })
      setGuidance(result.data)
    } catch (requestError) {
      setError(mapAiError(normaliseError(requestError)))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page-shell">
      <h1 className="page-title">Career guidance</h1>
      <div className="mt-6 grid gap-5 lg:grid-cols-[380px_1fr]">
        <Card>
          <form onSubmit={submit} className="space-y-4">
            <Textarea label="Career goal" value={goal} onChange={(event) => setGoal(event.target.value)} required />
            <div><Input label="Current skill" value={skillInput} onChange={(event) => setSkillInput(event.target.value)} /><Button type="button" variant="secondary" className="mt-2" onClick={addSkill}>Add skill</Button><div className="mt-3 flex flex-wrap gap-2">{skills.map((skill) => <Badge key={skill} tone="neutral">{skill}<button type="button" className="ml-2" onClick={() => setSkills((current) => current.filter((item) => item !== skill))} aria-label={`Remove ${skill}`}>×</button></Badge>)}</div></div>
            <Select label="Experience level" value={experience} onChange={(event) => setExperience(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></Select>
            <Button type="submit" loading={loading}>Get guidance</Button>
          </form>
          {error ? <p role="alert" className="mt-4 text-sm text-red-500">{error}</p> : null}
        </Card>
        <div>
          {!guidance ? <Card className="grid min-h-64 place-items-center text-center text-muted">Add your goal to receive guidance.</Card> : (
            <Card>
              {guidance.summary ? <><h2 className="text-xl font-bold">Summary</h2><p className="mt-3 leading-7 text-muted">{guidance.summary}</p></> : null}
              {guidance.recommendedTopics?.length ? <><h3 className="mt-6 font-semibold">Recommended topics</h3><div className="mt-3 flex flex-wrap gap-2">{guidance.recommendedTopics.map((topic) => <Badge key={topic} tone="accent">{topic}</Badge>)}</div></> : null}
              {guidance.technologies?.length ? <><h3 className="mt-6 font-semibold">Technologies</h3><div className="mt-3 flex flex-wrap gap-2">{guidance.technologies.map((technology) => <Badge key={technology} tone="neutral">{technology}</Badge>)}</div></> : null}
              {guidance.roadmap?.length ? <><h3 className="mt-6 font-semibold">Roadmap</h3><div className="mt-4 border-l border-border pl-5">{guidance.roadmap.map((phase, index) => <div key={index} className="relative pb-5"><span className="absolute -left-[27px] top-1 h-2 w-2 rounded-full bg-accent" /><p className="font-semibold">{phase.phase || `Phase ${index + 1}`}</p><p className="mt-1 text-sm text-muted">{phase.description}</p></div>)}</div></> : null}
              <p className="mt-5 text-xs text-muted">Durations are estimates.</p>
            </Card>
          )}
        </div>
      </div>
    </main>
  )
}
