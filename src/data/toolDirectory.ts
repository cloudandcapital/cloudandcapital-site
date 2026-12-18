import { tools } from './siteContent.ts';

// The walkthrough and directory both show Guard’s two-bill AWS sample.
export const guardExample = {
  image: '/images/cloud-cost-guard-billing-preview.jpg',
  imageAlt: 'Sample AWS bill with $1,310.13 in net cloud costs, including $720.13 for API compute. The chart shows positive charges by service.',
  imageWidth: 1216,
  imageHeight: 608,
} as const;

export type DirectoryTool = {
  slug: string;
  topics: ToolTopic[];
  name: string;
  kind: string;
  description: string;
  bring: string;
  result: string;
  action: string;
  href: string;
  external: boolean;
  destination: string;
  source: string;
  tone: 'sage' | 'rose' | 'sand';
  image: string;
  imageAlt: string;
  imageLabel?: string;
  imageWidth: number;
  imageHeight: number;
  companion?: { label: string; href: string };
  availability?: 'review';
};

export type ToolTopic = 'tech-spending' | 'money-investing' | 'ai-automation';

export const toolTopics: { id: ToolTopic; label: string; tone: DirectoryTool['tone'] }[] = [
  { id: 'tech-spending', label: 'Tech spending', tone: 'sage' },
  { id: 'money-investing', label: 'Money & investing', tone: 'sand' },
  { id: 'ai-automation', label: 'AI & automation', tone: 'rose' },
];

function releasedTool(slug: string) {
  const tool = tools.find(item => item.slug === slug);
  if (!tool) throw new Error(`Missing tool destination: ${slug}`);
  return tool;
}

export const directoryTools: DirectoryTool[] = [
  {
    slug: 'ai-cost-lens', topics: ['tech-spending', 'ai-automation'], name: 'AI Cost Lens', kind: 'AI costs',
    description: "You saved $40 on the subscription. How much time did you spend fixing the answers?",
    bring: "two prices and a few examples of the same task. You can try my $40 example first.",
    result: "Compare the cost of work you can actually use, or open the spending review to check a bill.",
    action: 'Open AI Cost Lens', href: releasedTool('ai-cost-lens').href, external: true,
    destination: 'ai_cost_lens', source: 'work_flagship', tone: 'sage',
    image: '/images/ai-cost-lens-usable-result-preview.jpg',
    imageAlt: 'AI Cost Lens comparing the price of a usable result after counting time spent reviewing each plan’s work',
    imageWidth: 1224, imageHeight: 724, imageLabel: 'A sample comparison',
    companion: { label: 'Walk through an example', href: '/insights/using-ai-cost-lens' },
  },
  {
    slug: 'cloud-cost-guard', topics: ['tech-spending'], name: 'Cloud Cost Guard', kind: 'Cloud bills',
    description: "The total went up. Was it storage, compute, or a few smaller charges that crept up together?",
    bring: "the sample bills, or all the files from one supported billing export.",
    result: "See the charges by service. Add an earlier bill to find the biggest changes.",
    action: 'Review my cloud bill', href: releasedTool('cloud-cost-guard-lumen').href, external: true,
    destination: 'cloud_cost_guard', source: 'work_decision_tools', tone: 'rose',
    ...guardExample, imageLabel: 'Cloud Cost Guard',
    companion: { label: 'How to review your own bill', href: '/insights/using-cloud-cost-guard' },
  },
  {
    slug: 'software-renewal-tracker', topics: ['tech-spending'], name: 'Software Renewal Tracker', kind: 'Software subscriptions',
    description: "You put the renewal in your calendar. Did you put in the last day you can cancel?",
    bring: "the price, billing schedule and notice terms for one subscription.",
    result: "Check what’s due each month and add the important dates to your calendar.",
    action: 'Open the renewal tracker', href: '/tools/software-renewal-tracker', external: false,
    destination: 'software_renewal_tracker', source: 'work_decision_tools', tone: 'sand',
    image: '/images/software-renewal-calendar-detail-preview.jpg',
    imageAlt: 'Software Renewal Tracker calendar walkthrough showing a subscription, notice deadline, renewal date and calendar download',
    imageWidth: 1363, imageHeight: 936, imageLabel: 'Software Renewal Tracker',
    companion: { label: 'How to use this tracker', href: '/insights/using-the-renewal-tracker' },
  },
  {
    slug: 'market-tape', topics: ['money-investing'], name: 'Market Tape', kind: 'Market dashboard',
    description: "Your fund gained 3%. Did it beat the market?",
    bring: "the date on the snapshot. There’s nothing to upload.",
    result: "See which equity ETFs beat SPY, then explore cloud costs and AI infrastructure spending.",
    action: 'Open Market Tape', href: releasedTool('market-tape').href, external: true,
    destination: 'market_tape', source: 'work_market_context', tone: 'sage',
    image: '/images/market-tape-snapshot-review.jpg',
    imageAlt: 'An actual Market Tape snapshot showing market internals, price-change periods, and momentum scores',
    imageWidth: 1104, imageHeight: 551,
    companion: { label: 'Read the snapshot with me', href: '/insights/using-market-tape' },
  },
  {
    slug: 'signal-audit', topics: ['tech-spending'], name: 'Signal Audit', kind: 'Spending decisions',
    description: "The report explained the bill perfectly. Did it get to anyone in time to change it?",
    bring: "one team, a recent spending decision and 12 questions.",
    result: "Find where the information got stuck, who to talk to and one thing to try next.",
    action: 'Start Signal Audit', href: releasedTool('signal-audit').href, external: false,
    destination: 'signal_audit', source: 'work_decision_tools', tone: 'sage',
    image: '/images/signal-audit-result-review.jpg',
    imageAlt: 'An actual Signal Audit example with 78 out of 100 for understanding spending and 28 out of 100 for using it in decisions',
    imageWidth: 1015, imageHeight: 518, imageLabel: 'Example answers',
    companion: { label: 'Use the result with me', href: '/insights/using-signal-audit' },
  },
];

export const upcomingTools: {
  slug: string;
  name: string;
  topics: ToolTopic[];
  description: string;
  next?: boolean;
  preview: [string, string];
  tone: 'sage' | 'rose' | 'sand';
}[] = [
  {
    slug: 'monthly-money-planner',
    name: 'Monthly Money Planner',
    topics: ['money-investing'],
    description: 'A place to plan your monthly budget, spending, and saving.',
    preview: ['Make room.', 'Make a plan.'], tone: 'sage',
  },
  {
    slug: 'business-cash-flow-planner',
    name: 'Business Cash Flow Planner',
    topics: ['money-investing'],
    description: 'Map money coming in and going out, and plan your business cash buffer.',
    preview: ['Cash in.', 'Cash out.'], tone: 'sand',
  },
  {
    slug: 'worth-it-calculator',
    name: 'Worth It Calculator',
    topics: ['money-investing', 'tech-spending'],
    description: 'Compare what something costs with the time it could save you.',
    preview: ['Time saved.', 'Money spent.'], tone: 'rose',
  },
  {
    slug: 'personal-ai-helper',
    name: 'Your own AI helper',
    next: true,
    topics: ['ai-automation'],
    description: 'A guided setup for a personal AI agent, with its own animal character. Choose a task, connect the tools it needs, and learn how to check its work.',
    preview: ['Less admin.', 'More you.'], tone: 'rose',
  },
];
