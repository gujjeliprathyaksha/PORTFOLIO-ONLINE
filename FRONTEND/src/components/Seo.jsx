import { Helmet } from 'react-helmet-async'

export default function Seo({ title, description, image = '/icons/icon-512.png', noindex = false, brand = 'Portfolio Online' }) {
  const pageTitle = title ? `${title} | ${brand}` : `${brand} Portfolio`
  const pageDescription = description || 'Explore a developer portfolio, projects, experience, and resume.'
  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      {noindex ? <meta name="robots" content="noindex,nofollow" /> : null}
      <link rel="canonical" href={typeof window === 'undefined' ? '/' : window.location.href} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={image} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
    </Helmet>
  )
}
