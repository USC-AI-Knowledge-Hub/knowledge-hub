/**
 * The program's first course list (three "proficiency buckets"), kept for its ids. The course and certification
 * roadmap (roadmap.ts) replaced it: 13 of these 15 courses are on the roadmap under the same id, so their board
 * posts and visitors' ticks carry over, and the other two keep their boards (team.ts) so their posts stay reachable.
 * A course's id is stored with board posts and progress, so don't rename one.
 */

export interface BucketCourse {
  id: string;
  title: string;
  provider: string;
  url: string;
  bucket: 1 | 2 | 3;
}

const c = (bucket: BucketCourse["bucket"], id: string, title: string, provider: string, url: string): BucketCourse => ({ id, title, provider, url, bucket });

export const BUCKET_COURSES: readonly BucketCourse[] = [
  c(1, "google-intro-genai", "Introduction to Generative AI", "Google", "https://www.skills.google/course_templates/536"),
  c(1, "openai-ai-foundations", "AI Foundations", "OpenAI", "https://academy.openai.com/public/courses/ai-foundations-juzjs"),
  c(1, "dlai-genai-for-everyone", "Generative AI for Everyone", "DeepLearning.AI", "https://www.deeplearning.ai/courses/generative-ai-for-everyone"),
  c(1, "claude-101", "Claude 101", "Anthropic", "https://academy.claude.com/courses/claude-101"),
  c(2, "openai-applied-ai-foundations", "Applied AI Foundations", "OpenAI", "https://academy.openai.com/public/courses/applied-ai-foundations-szsmv"),
  c(2, "openai-agents-workflows", "Agents and Workflows", "OpenAI", "https://academy.openai.com/public/courses/agents-and-workflows-bieml"),
  c(2, "anthropic-ai-fluency-framework", "AI Fluency: Framework and Foundations", "Anthropic", "https://academy.claude.com/courses/ai-fluency-framework-foundations"),
  c(2, "anthropic-ai-fluency-students", "AI Fluency for Students", "Anthropic", "https://anthropic.skilljar.com/ai-fluency-for-students"),
  c(2, "kaggle-ai-ethics", "Introduction to AI Ethics", "Kaggle", "https://www.kaggle.com/learn/intro-to-ai-ethics"),
  c(2, "dlai-ai-prompting", "AI Prompting for Everyone", "DeepLearning.AI", "https://www.deeplearning.ai/courses/ai-prompting-for-everyone"),
  c(3, "dlai-prompt-eng-developers", "ChatGPT Prompt Engineering for Developers", "DeepLearning.AI", "https://www.deeplearning.ai/courses/chatgpt-prompt-eng"),
  c(3, "hf-ai-agents", "AI Agents (units 0-1)", "Hugging Face", "https://huggingface.co/learn/agents-course/en/unit0/introduction"),
  c(3, "claude-code-101", "Claude Code 101", "Anthropic", "https://anthropic.skilljar.com/claude-code-101"),
  c(3, "dlai-agent-skills", "Agent Skills with Anthropic", "Anthropic and DeepLearning.AI", "https://www.deeplearning.ai/courses/agent-skills-with-anthropic"),
  c(3, "dlai-vibe-coding-replit", "Vibe Coding 101 with Replit", "Replit and DeepLearning.AI", "https://www.deeplearning.ai/courses/vibe-coding-101-with-replit"),
];
