import type { CategoryId } from "@/lib/studio/model";

/** AI Skills Studio copy. Examples describe what we can build on request; none is sold as a ready-made product. */

export type StudioExample = { title: string; does: string };
export type StudioCategory = { id: Exclude<CategoryId, "other">; title: string; intro: string; examples: StudioExample[] };

export const CATEGORIES: StudioCategory[] = [
  {
    id: "business",
    title: "Business and administration",
    intro: "For the reports, documents and messages that take up a working week.",
    examples: [
      { title: "Report preparation", does: "Turns your notes, figures and last month's report into a draft in your company's structure and tone, ready for you to check." },
      { title: "Spreadsheet automation", does: "Cleans exported data, applies your rules and produces the summary tables and formulas you build by hand today." },
      { title: "Customer communication", does: "Drafts replies to enquiries, quotes and complaints using your prices, policies and the way your business speaks." },
      { title: "Document processing", does: "Reads invoices, forms or contracts and pulls out the details you need into a consistent table." },
      { title: "Business workflow assistance", does: "Follows your own checklist for a repeated process, such as onboarding a client, and prepares each document along the way." },
    ],
  },
  {
    id: "education",
    title: "Education and research",
    intro: "For teachers, students and researchers who work with a lot of reading.",
    examples: [
      { title: "Research assistant", does: "Helps you plan a literature search, summarise sources faithfully and keep references in the citation style you use." },
      { title: "Lesson preparation", does: "Builds lesson plans, worksheets and marking guides from your syllabus, at the level of your class." },
      { title: "Study and revision assistant", does: "Quizzes you on your own notes and past papers, and explains the questions you get wrong." },
      { title: "Document analysis", does: "Works through long reports or policy documents and answers questions with the page it found the answer on." },
      { title: "Academic organisation", does: "Breaks a thesis or project into milestones and keeps your chapters, notes and deadlines in order." },
    ],
  },
  {
    id: "career",
    title: "Career and freelancing",
    intro: "For job seekers and independent professionals.",
    examples: [
      { title: "CV improvement", does: "Reviews your CV against a job advert and suggests specific, honest changes to wording and structure." },
      { title: "Job application assistance", does: "Prepares a tailored cover letter and application email from your CV and the advert, in your voice." },
      { title: "Proposal writing", does: "Drafts client proposals from a brief, using your services, rates and past work." },
      { title: "Interview preparation", does: "Runs practice interviews for a named role and gives feedback on each answer." },
      { title: "Freelance workflow assistance", does: "Handles the admin around client work: briefs, follow-ups, invoices and project summaries." },
    ],
  },
  {
    id: "marketing",
    title: "Marketing and social media",
    intro: "For businesses and creators who publish every week.",
    examples: [
      { title: "Content planning", does: "Builds a monthly content calendar around your products, seasons and campaigns." },
      { title: "Brand voice assistant", does: "Writes in your brand's established tone, using your own approved examples as the reference." },
      { title: "Caption and campaign development", does: "Drafts captions, hooks and campaign copy for each platform from one product brief." },
      { title: "Social media workflow assistance", does: "Turns one piece of content into posts for several channels and keeps track of what was published." },
    ],
  },
  {
    id: "software",
    title: "Software and technology",
    intro: "For developers and technical teams.",
    examples: [
      { title: "Coding assistant", does: "Works to your team's conventions, stack and folder structure instead of generic examples." },
      { title: "Debugging workflow", does: "Follows a set procedure to reproduce a bug, narrow down the cause and propose a tested fix." },
      { title: "Testing assistant", does: "Writes and reviews tests for your codebase in the framework you already use." },
      { title: "Technical documentation", does: "Produces and updates READMEs, API references and handover notes from the code itself." },
    ],
  },
  {
    id: "content",
    title: "Content creation",
    intro: "For video makers, writers and production teams.",
    examples: [
      { title: "Video script development", does: "Develops scripts from an idea or outline, with timing and shot notes in your format." },
      { title: "Content research", does: "Gathers background on a topic and separates checked facts from claims that still need a source." },
      { title: "Production planning", does: "Turns a script into a shot list, schedule and equipment checklist." },
      { title: "Caption and subtitle workflow", does: "Prepares, formats and checks subtitles and captions from your transcripts." },
    ],
  },
];

export const CATEGORY_OPTIONS: { id: CategoryId; label: string }[] = [
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.title })),
  { id: "other", label: "Something else" },
];

export const PROCESS = [
  { title: "Tell us what you need", text: "Describe the task, problem or workflow you want to improve. Plain words are fine." },
  { title: "Our team reviews your request", text: "We assess feasibility, clarify requirements with you and choose the right platform and technical approach." },
  { title: "Approve your quotation", text: "We send you the proposed scope, price and delivery timeline. Nothing is charged before you approve." },
  { title: "Pay a 50% deposit", text: "Development starts once you have approved the quotation and your deposit is confirmed." },
  { title: "We build and test your skill", text: "We develop the skill and test it against the requirements we agreed with you." },
  { title: "Receive your finished skill", text: "We share a preview. Once the balance is confirmed, you receive the full package and installation guide." },
];

/** What a delivery can include, depending on the agreed scope. */
export const PACKAGE = [
  "The skill folder, with its instructions",
  "Configuration files for your platform",
  "Scripts or supporting files where the scope needs them",
  "An installation guide written for you",
  "Usage examples",
  "Testing notes against the agreed requirements",
  "Compatibility notes: where it works and where it does not",
];

export const FAQ = [
  {
    q: "Is this a chatbot or a tool that writes skills for me?",
    a: "No. A member of our team reads your request, plans the work, builds the skill and tests it. You talk to people, by WhatsApp or email, from first message to delivery.",
  },
  {
    q: "How much does a skill cost?",
    a: "Every request is different, so we do not have a fixed price list. We review your request first and send a quotation with the scope, price and delivery date. You decide whether to go ahead.",
  },
  {
    q: "How long does it take?",
    a: "For standard, clearly scoped requests our target is 3 to 5 days after you approve the scope and your deposit is confirmed. Larger projects can take longer, and we tell you the timeline before you pay anything.",
  },
  {
    q: "How do I pay?",
    a: "By MTN Mobile Money or Orange Money: 50% to start development, and the remaining 50% before the final download. You never pay just for submitting a request.",
  },
  {
    q: "Will the skill work on any AI platform?",
    a: "Not always. A skill built for one platform may not work the same way on another. We tell you which platform it is built and tested for, and the compatibility notes in your package say what to expect elsewhere.",
  },
  {
    q: "I do not know which platform to use. Can I still ask?",
    a: "Yes. Choose \"I'm not sure, please advise me\" on the form. We recommend a platform as part of the quotation and explain why.",
  },
  {
    q: "What happens to the documents I send?",
    a: "They are stored privately and used only by our team to understand and build your request. They are never published.",
  },
];
