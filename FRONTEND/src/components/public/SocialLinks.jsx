import { Github, Linkedin, Globe, Mail } from 'lucide-react'
import { trackEvent } from '../../services/analytics.js'

const icons = { github: Github, linkedin: Linkedin, mail: Mail, website: Globe }

export default function SocialLinks({ links = [] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link, index) => {
        const platform = link.platform?.toLowerCase()
        const Component = icons[platform] || Globe
        return (
          <a key={`${platform}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(platform === 'linkedin' ? 'linkedin_click' : platform === 'github' ? 'github_click' : 'social_click', link.url)} className="grid h-10 w-10 place-items-center rounded-xl border border-border text-muted hover:border-accent hover:text-accent" aria-label={link.label || link.platform}>
            <Component size={18} />
          </a>
        )
      })}
    </div>
  )
}
