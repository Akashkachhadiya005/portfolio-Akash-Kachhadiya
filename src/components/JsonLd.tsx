import { siteConfig } from "@/data/site-config";
import { faqs } from "@/data/faq";
import { projects } from "@/data/projects";
import { certifications } from "@/data/certifications";
import { siteUrl as baseUrl } from "@/lib/site-url";

export function JsonLd() {
  const personId = `${baseUrl}/#person`;
  const websiteId = `${baseUrl}/#website`;
  const profileId = `${baseUrl}/#profilepage`;

  const graphSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: siteConfig.name,
        alternateName: [
          "Akash Kachhadiya AI Engineer",
          "Akash Kachhadiya ML Engineer",
          "Akash Kachhadiya AWS",
        ],
        jobTitle: "AI/ML Engineer",
        description:
          "Akash Kachhadiya is an AI Engineer at Calyza Tech in Ahmedabad, India, holding three AWS certifications (Machine Learning Engineer Associate, Solutions Architect Associate, AI Practitioner). Specializes in Machine Learning, Generative AI, RAG systems, MLOps, Python, and AWS.",
        image: `${baseUrl}/images/akash.jpg`,
        url: baseUrl,
        mainEntityOfPage: profileId,
        email: siteConfig.email,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Ahmedabad",
          addressRegion: "Gujarat",
          addressCountry: "IN",
        },
        sameAs: [siteConfig.github, siteConfig.linkedin],
        alumniOf: [
          {
            "@type": "EducationalOrganization",
            name: "V. L. Shah College of Commerce",
          },
          {
            "@type": "EducationalOrganization",
            name: "Datamites Global Institute for Data Science",
          },
        ],
        knowsAbout: [
          "Artificial Intelligence",
          "Machine Learning",
          "Generative AI",
          "Large Language Models (LLMs)",
          "Retrieval-Augmented Generation (RAG)",
          "Multi-Agent Systems",
          "Deep Learning",
          "Natural Language Processing (NLP)",
          "MLOps",
          "Amazon Web Services (AWS)",
          "Amazon Bedrock",
          "Amazon SageMaker",
          "Python",
          "SQL",
          "Data Science",
          "Databricks",
          "Scikit-Learn",
          "XGBoost",
        ],
        hasCredential: certifications.map((cert) => ({
          "@type": "EducationalOccupationalCredential",
          name: cert.name,
          credentialCategory: "certification",
          datePublished: cert.issueDate,
          ...(cert.credentialId ? { identifier: cert.credentialId } : {}),
          recognizedBy: {
            "@type": "Organization",
            name: cert.issuer,
          },
        })),
        worksFor: {
          "@type": "Organization",
          name: "Calyza Tech",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Ahmedabad",
            addressRegion: "Gujarat",
            addressCountry: "IN",
          },
        },
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: "Akash Kachhadiya — AI/ML Engineer Portfolio",
        url: baseUrl,
        description: siteConfig.description,
        publisher: { "@id": personId },
        inLanguage: "en-US",
      },
      {
        "@type": "ProfilePage",
        "@id": profileId,
        url: baseUrl,
        name: "Akash Kachhadiya — AI/ML Engineer, Cloud Engineer & Data Scientist",
        isPartOf: { "@id": websiteId },
        about: { "@id": personId },
        mainEntity: { "@id": personId },
        significantLink: [`${baseUrl}/projects`, `${baseUrl}/certifications`],
      },
      {
        "@type": "ItemList",
        "@id": `${baseUrl}/#projects`,
        name: "AI & Machine Learning Case Studies by Akash Kachhadiya",
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "CreativeWork",
            name: project.title,
            description: `${project.tagline} (${project.impact})`,
            url: `${baseUrl}/projects/${project.slug}`,
            author: { "@id": personId },
            keywords: project.stack.join(", "),
          },
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${baseUrl}/#faq`,
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graphSchema) }}
    />
  );
}
