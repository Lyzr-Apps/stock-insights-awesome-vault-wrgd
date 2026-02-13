'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { getSchedule, getScheduleLogs, pauseSchedule, resumeSchedule, triggerScheduleNow, cronToHuman } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { HiChartBar, HiLightBulb, HiClock, HiCog6Tooth, HiArrowTrendingUp, HiArrowTrendingDown, HiPlay, HiPause, HiBolt, HiCheckCircle, HiXCircle, HiChevronDown, HiChevronUp, HiArrowPath, HiEnvelope, HiShieldCheck, HiEye, HiAdjustmentsHorizontal } from 'react-icons/hi2'
import { FiActivity, FiTarget, FiTrendingUp, FiInfo } from 'react-icons/fi'
import { Loader2 } from 'lucide-react'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PORTFOLIO_AGENT_ID = '698f360278357a0e3473e982'
const ADVISOR_AGENT_ID = '698f361c78357a0e3473e984'
const SCHEDULE_ID = '698f361d399dfadeac37481a'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface StockPerformance {
  symbol: string
  change: string
  analysis: string
}

interface PortfolioAnalysis {
  portfolio_summary: string
  total_change_percent: string
  top_performers: StockPerformance[]
  underperformers: StockPerformance[]
  market_trends: string[]
  risk_assessment: string
  outlook: string
  email_status: string
  analysis_date: string
  timestamp?: string
}

interface Recommendation {
  symbol: string
  company_name: string
  recommendation: string
  confidence: string
  current_price: string
  price_target_bull: string
  price_target_base: string
  price_target_bear: string
  fundamental_analysis: string
  technical_analysis: string
  news_sentiment: string
  risk_factors: string
  summary: string
}

interface AdvisorResults {
  market_overview: string
  recommendations: Recommendation[]
  general_outlook: string
  analysis_timestamp: string
  analysis_depth: string
}

type Screen = 'dashboard' | 'advisor' | 'history' | 'settings'

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_PORTFOLIO_ANALYSIS: PortfolioAnalysis = {
  portfolio_summary: 'Your portfolio showed **strong momentum** this week, driven by technology and healthcare sectors. Overall allocation remains well-diversified with a slight overweight in growth stocks. The portfolio outperformed the S&P 500 benchmark by 1.2% during this analysis period.',
  total_change_percent: '+3.47%',
  top_performers: [
    { symbol: 'NVDA', change: '+8.2%', analysis: 'Strong earnings beat with AI chip demand continuing to accelerate. Data center revenue exceeded expectations by 15%, driving the stock higher.' },
    { symbol: 'AAPL', change: '+4.1%', analysis: 'iPhone 16 pre-orders surpassed estimates. Services revenue hit a new record, demonstrating the strength of the ecosystem.' },
    { symbol: 'MSFT', change: '+3.5%', analysis: 'Azure cloud growth re-accelerated to 31% YoY. Copilot AI integration showing early monetization signals across enterprise clients.' },
  ],
  underperformers: [
    { symbol: 'TSLA', change: '-2.3%', analysis: 'Price cuts in China weighed on margins outlook. Competition from BYD and other EV makers intensifying in key markets.' },
    { symbol: 'DIS', change: '-1.8%', analysis: 'Streaming subscriber growth slowed. Parks revenue was solid but content costs remain elevated heading into next quarter.' },
  ],
  market_trends: [
    'AI infrastructure spending continues to drive semiconductor and cloud stocks higher',
    'Federal Reserve signaling potential rate cuts in upcoming meetings, boosting growth equities',
    'Consumer spending remains resilient despite higher interest rates, supporting retail sector',
    'Energy sector faces headwinds from declining oil prices and OPEC production uncertainty',
  ],
  risk_assessment: 'Portfolio risk level is **moderate**. Current beta of 1.15 suggests slightly higher volatility than the broader market. Concentration in technology (42% of portfolio) is the primary risk factor. Consider adding defensive positions in utilities or consumer staples for balance.',
  outlook: 'The near-term outlook is **cautiously optimistic**. Earnings season has been better than expected, and the macroeconomic backdrop supports continued equity gains. However, geopolitical tensions and potential policy changes warrant maintaining some defensive positioning. Target portfolio growth of 8-12% for the next quarter.',
  email_status: 'Report sent successfully to investor@email.com',
  analysis_date: '2026-02-13',
  timestamp: '2026-02-13T07:00:00Z',
}

const SAMPLE_ADVISOR_RESULTS: AdvisorResults = {
  market_overview: 'Markets are trading near all-time highs with the S&P 500 up 12% YTD. **Technology and healthcare** continue to lead, while energy and utilities lag. Volatility remains low with the VIX at 14.2, suggesting investor complacency. Key catalysts ahead include Fed minutes, CPI data release, and Q4 earnings from major banks.',
  recommendations: [
    {
      symbol: 'AMZN',
      company_name: 'Amazon.com Inc.',
      recommendation: 'BUY',
      confidence: '87%',
      current_price: '$198.50',
      price_target_bull: '$245.00',
      price_target_base: '$225.00',
      price_target_bear: '$175.00',
      fundamental_analysis: 'AWS revenue growth re-accelerating to 19% YoY. Operating margins expanding significantly as cost optimization initiatives take hold. Advertising business becoming a meaningful profit center with 25% growth.',
      technical_analysis: 'Stock trading above both 50-day and 200-day moving averages. RSI at 62, suggesting room for further upside before overbought conditions. Strong support at $185 level.',
      news_sentiment: 'Positive sentiment driven by Prime Day record sales, AWS AI service launches, and healthcare division expansion. Analyst upgrades from Goldman Sachs and Morgan Stanley.',
      risk_factors: 'Regulatory scrutiny from FTC antitrust investigation. Increased competition in cloud from Microsoft Azure and Google Cloud. Consumer spending slowdown could impact retail segment.',
      summary: 'Amazon remains a top pick with multiple growth drivers across cloud, advertising, and retail. Valuation is reasonable at 28x forward earnings given the growth trajectory.',
    },
    {
      symbol: 'JPM',
      company_name: 'JPMorgan Chase & Co.',
      recommendation: 'HOLD',
      confidence: '72%',
      current_price: '$205.30',
      price_target_bull: '$235.00',
      price_target_base: '$215.00',
      price_target_bear: '$180.00',
      fundamental_analysis: 'Net interest income stabilizing after rapid growth phase. Investment banking fees recovering as M&A activity picks up. Credit quality remains strong with low charge-off rates.',
      technical_analysis: 'Trading in a consolidation range between $195-$210. MACD showing neutral momentum. Volume declining, suggesting a breakout is pending.',
      news_sentiment: 'Mixed sentiment. Jamie Dimon cautionary comments on economy offset by strong quarterly results. Commercial real estate exposure remains a concern for investors.',
      risk_factors: 'Potential recession would increase loan losses. Net interest margin compression if Fed cuts rates aggressively. Regulatory capital requirements may increase.',
      summary: 'JPM is well-positioned but upside is limited at current valuations. Hold existing positions and consider adding on pullbacks below $195.',
    },
  ],
  general_outlook: 'The market environment favors **quality growth stocks** with strong earnings visibility. We recommend maintaining a balanced portfolio with 60% equities, 30% fixed income, and 10% alternatives. Focus on companies with pricing power, recurring revenue, and AI-driven productivity gains. Reduce exposure to highly leveraged companies and cyclical sectors sensitive to economic slowdown.',
  analysis_timestamp: '2026-02-13T10:30:00Z',
  analysis_depth: 'Deep Analysis',
}

// ---------------------------------------------------------------------------
// Markdown Renderer
// ---------------------------------------------------------------------------

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-2 mb-1 text-foreground">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-2 mb-1 text-foreground">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-3 mb-1 text-foreground">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-muted-foreground leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sidebar Component
// ---------------------------------------------------------------------------

function AppSidebar({ activeScreen, onNavigate }: { activeScreen: Screen; onNavigate: (s: Screen) => void }) {
  const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <HiChartBar className="w-4 h-4" /> },
    { id: 'advisor', label: 'Advisor', icon: <HiLightBulb className="w-4 h-4" /> },
    { id: 'history', label: 'History', icon: <HiClock className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <HiCog6Tooth className="w-4 h-4" /> },
  ]

  return (
    <div className="w-56 min-h-screen flex flex-col border-r border-border" style={{ background: 'hsl(220 24% 8%)' }}>
      <div className="p-4 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center">
          <FiActivity className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight text-foreground">StockPulse</h1>
          <p className="text-[10px] text-muted-foreground">Portfolio Analytics</p>
        </div>
      </div>
      <Separator className="opacity-50" />
      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-sm font-medium transition-colors',
              activeScreen === item.id
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-3">
        <div className="p-2.5 rounded-sm border border-border bg-secondary/30">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Agents</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-accent" />
              <span className="text-[11px] text-foreground">Portfolio Analysis</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-accent" />
              <span className="text-[11px] text-foreground">Investment Advisor</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Stock Performance Card
// ---------------------------------------------------------------------------

function StockCard({ stock, isPositive }: { stock: StockPerformance; isPositive: boolean }) {
  const changeValue = stock?.change ?? ''
  const isUp = changeValue.startsWith('+') || isPositive

  return (
    <div className="p-3 rounded-sm border border-border bg-card">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{stock?.symbol ?? 'N/A'}</span>
          {isUp ? (
            <HiArrowTrendingUp className="w-3.5 h-3.5 text-accent" />
          ) : (
            <HiArrowTrendingDown className="w-3.5 h-3.5 text-destructive" />
          )}
        </div>
        <Badge className={cn('text-[11px] rounded-sm', isUp ? 'bg-accent/15 text-accent border-accent/30' : 'bg-destructive/15 text-destructive border-destructive/30')} variant="outline">
          {changeValue}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{stock?.analysis ?? ''}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Recommendation Card
// ---------------------------------------------------------------------------

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const recType = (rec?.recommendation ?? '').toUpperCase()
  const recColor = recType === 'BUY' ? 'bg-accent/15 text-accent border-accent/30' : recType === 'SELL' ? 'bg-destructive/15 text-destructive border-destructive/30' : 'bg-yellow-500/15 text-yellow-500 border-yellow-500/30'

  return (
    <Card className="border border-border bg-card rounded-sm">
      <CardHeader className="p-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-base font-semibold text-foreground">{rec?.symbol ?? ''}</span>
            <span className="text-xs text-muted-foreground">{rec?.company_name ?? ''}</span>
          </div>
          <Badge className={cn('rounded-sm text-[11px] font-semibold', recColor)} variant="outline">
            {recType || 'N/A'}
          </Badge>
        </div>
        <div className="flex items-center gap-4 mt-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-muted-foreground uppercase">Confidence</span>
            <span className="text-xs font-medium text-foreground">{rec?.confidence ?? 'N/A'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-muted-foreground uppercase">Price</span>
            <span className="text-xs font-medium text-foreground">{rec?.current_price ?? 'N/A'}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="p-2 rounded-sm bg-accent/10 border border-accent/20 text-center">
            <p className="text-[9px] text-accent uppercase font-medium">Bull</p>
            <p className="text-xs font-semibold text-accent">{rec?.price_target_bull ?? '-'}</p>
          </div>
          <div className="p-2 rounded-sm bg-primary/10 border border-primary/20 text-center">
            <p className="text-[9px] text-primary uppercase font-medium">Base</p>
            <p className="text-xs font-semibold text-primary">{rec?.price_target_base ?? '-'}</p>
          </div>
          <div className="p-2 rounded-sm bg-destructive/10 border border-destructive/20 text-center">
            <p className="text-[9px] text-destructive uppercase font-medium">Bear</p>
            <p className="text-xs font-semibold text-destructive">{rec?.price_target_bear ?? '-'}</p>
          </div>
        </div>

        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="fundamental" className="border-border">
            <AccordionTrigger className="text-xs py-2 text-muted-foreground hover:text-foreground hover:no-underline">Fundamental Analysis</AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {renderMarkdown(rec?.fundamental_analysis ?? '')}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="technical" className="border-border">
            <AccordionTrigger className="text-xs py-2 text-muted-foreground hover:text-foreground hover:no-underline">Technical Analysis</AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {renderMarkdown(rec?.technical_analysis ?? '')}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="sentiment" className="border-border">
            <AccordionTrigger className="text-xs py-2 text-muted-foreground hover:text-foreground hover:no-underline">News Sentiment</AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {renderMarkdown(rec?.news_sentiment ?? '')}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="risk" className="border-b-0 border-border">
            <AccordionTrigger className="text-xs py-2 text-muted-foreground hover:text-foreground hover:no-underline">Risk Factors</AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {renderMarkdown(rec?.risk_factors ?? '')}
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {rec?.summary && (
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">Summary</p>
            <p className="text-xs text-muted-foreground leading-relaxed">{formatInline(rec.summary)}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Dashboard Screen
// ---------------------------------------------------------------------------

function DashboardScreen({
  lastAnalysis,
  portfolioLoading,
  portfolioSymbols,
  statusMessage,
  onRunAnalysis,
  onNavigate,
  showSample,
}: {
  lastAnalysis: PortfolioAnalysis | null
  portfolioLoading: boolean
  portfolioSymbols: string
  statusMessage: string
  onRunAnalysis: () => void
  onNavigate: (s: Screen) => void
  showSample: boolean
}) {
  const data = showSample ? SAMPLE_PORTFOLIO_ANALYSIS : lastAnalysis

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Dashboard</h2>
          <p className="text-xs text-muted-foreground">Portfolio overview and quick actions</p>
        </div>
      </div>

      {/* Portfolio Summary Card */}
      <Card className="border border-border bg-card rounded-sm">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">Portfolio Analysis</CardTitle>
            <Button
              size="sm"
              onClick={onRunAnalysis}
              disabled={portfolioLoading}
              className="h-7 text-xs rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {portfolioLoading ? (
                <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Analyzing...</>
              ) : (
                <><HiPlay className="w-3 h-3 mr-1.5" /> Run Analysis</>
              )}
            </Button>
          </div>
          {portfolioSymbols && (
            <p className="text-xs text-muted-foreground mt-1">Tracking: {portfolioSymbols}</p>
          )}
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {statusMessage && (
            <div className="flex items-center gap-2 p-2 rounded-sm bg-primary/10 border border-primary/20 mb-3">
              <FiInfo className="w-3.5 h-3.5 text-primary flex-shrink-0" />
              <p className="text-xs text-primary">{statusMessage}</p>
            </div>
          )}
          {data ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-3 py-1.5 rounded-sm bg-secondary border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase">Total Change</p>
                  <p className={cn('text-lg font-bold', (data?.total_change_percent ?? '').startsWith('+') ? 'text-accent' : (data?.total_change_percent ?? '').startsWith('-') ? 'text-destructive' : 'text-foreground')}>
                    {data?.total_change_percent ?? 'N/A'}
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-sm bg-secondary border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase">Analysis Date</p>
                  <p className="text-sm font-medium text-foreground">{data?.analysis_date ?? 'N/A'}</p>
                </div>
                {data?.email_status && (
                  <div className="px-3 py-1.5 rounded-sm bg-secondary border border-border">
                    <p className="text-[10px] text-muted-foreground uppercase">Email</p>
                    <div className="flex items-center gap-1">
                      <HiEnvelope className="w-3 h-3 text-accent" />
                      <p className="text-xs text-foreground truncate max-w-[140px]">{data.email_status}</p>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">Summary</p>
                {renderMarkdown(data?.portfolio_summary ?? '')}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <HiChartBar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No analysis yet</p>
              <p className="text-xs text-muted-foreground mt-1">Configure your stocks in Settings and run your first analysis</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      {data && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="border border-border bg-card rounded-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <FiTarget className="w-3.5 h-3.5 text-primary" />
                <p className="text-[10px] text-muted-foreground uppercase">Top Performer</p>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {Array.isArray(data?.top_performers) && data.top_performers.length > 0 ? data.top_performers[0]?.symbol ?? 'N/A' : 'N/A'}
              </p>
              <p className="text-xs text-accent">
                {Array.isArray(data?.top_performers) && data.top_performers.length > 0 ? data.top_performers[0]?.change ?? '' : ''}
              </p>
            </CardContent>
          </Card>
          <Card className="border border-border bg-card rounded-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <HiShieldCheck className="w-3.5 h-3.5 text-yellow-500" />
                <p className="text-[10px] text-muted-foreground uppercase">Risk Level</p>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {(data?.risk_assessment ?? '').toLowerCase().includes('moderate') ? 'Moderate' : (data?.risk_assessment ?? '').toLowerCase().includes('high') ? 'High' : (data?.risk_assessment ?? '').toLowerCase().includes('low') ? 'Low' : 'Assessed'}
              </p>
            </CardContent>
          </Card>
          <Card className="border border-border bg-card rounded-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <FiActivity className="w-3.5 h-3.5 text-accent" />
                <p className="text-[10px] text-muted-foreground uppercase">Stocks Tracked</p>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {(Array.isArray(data?.top_performers) ? data.top_performers.length : 0) + (Array.isArray(data?.underperformers) ? data.underperformers.length : 0)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Navigation Cards */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigate('advisor')} className="text-left">
          <Card className="border border-border bg-card rounded-sm hover:border-primary/50 transition-colors cursor-pointer">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-sm bg-primary/15 flex items-center justify-center">
                  <HiLightBulb className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm font-semibold text-foreground">Investment Advisor</span>
              </div>
              <p className="text-xs text-muted-foreground">Get AI-powered stock recommendations and market insights</p>
            </CardContent>
          </Card>
        </button>
        <button onClick={() => onNavigate('history')} className="text-left">
          <Card className="border border-border bg-card rounded-sm hover:border-primary/50 transition-colors cursor-pointer">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-sm bg-accent/15 flex items-center justify-center">
                  <HiClock className="w-4 h-4 text-accent" />
                </div>
                <span className="text-sm font-semibold text-foreground">Analysis History</span>
              </div>
              <p className="text-xs text-muted-foreground">Review past portfolio analyses and track performance trends</p>
            </CardContent>
          </Card>
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Investment Advisor Screen
// ---------------------------------------------------------------------------

function AdvisorScreen({
  advisorResults,
  advisorLoading,
  advisorInput,
  setAdvisorInput,
  analysisDepth,
  setAnalysisDepth,
  statusMessage,
  onGetInsights,
  showSample,
}: {
  advisorResults: AdvisorResults | null
  advisorLoading: boolean
  advisorInput: string
  setAdvisorInput: (v: string) => void
  analysisDepth: 'quick' | 'deep'
  setAnalysisDepth: (v: 'quick' | 'deep') => void
  statusMessage: string
  onGetInsights: () => void
  showSample: boolean
}) {
  const data = showSample ? SAMPLE_ADVISOR_RESULTS : advisorResults
  const recs = Array.isArray(data?.recommendations) ? data.recommendations : []

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Investment Advisor</h2>
        <p className="text-xs text-muted-foreground">Get AI-powered stock recommendations with detailed analysis</p>
      </div>

      {/* Input Section */}
      <Card className="border border-border bg-card rounded-sm">
        <CardContent className="p-4">
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Stock Symbols</Label>
              <Input
                value={advisorInput}
                onChange={(e) => setAdvisorInput(e.target.value)}
                placeholder="e.g., AAPL, MSFT, GOOGL, AMZN"
                className="h-8 text-sm rounded-sm bg-input border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Label className="text-xs text-muted-foreground">Analysis Depth</Label>
                <div className="flex items-center gap-2">
                  <span className={cn('text-xs', analysisDepth === 'quick' ? 'text-foreground font-medium' : 'text-muted-foreground')}>Quick</span>
                  <Switch
                    checked={analysisDepth === 'deep'}
                    onCheckedChange={(checked) => setAnalysisDepth(checked ? 'deep' : 'quick')}
                  />
                  <span className={cn('text-xs', analysisDepth === 'deep' ? 'text-foreground font-medium' : 'text-muted-foreground')}>Deep</span>
                </div>
              </div>
              <Button
                onClick={onGetInsights}
                disabled={advisorLoading}
                className="h-8 text-xs rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {advisorLoading ? (
                  <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Analyzing...</>
                ) : (
                  <><HiLightBulb className="w-3 h-3 mr-1.5" /> Get Investment Insights</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {statusMessage && !data && (
        <div className="flex items-center gap-2 p-3 rounded-sm bg-primary/10 border border-primary/20">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          <p className="text-xs text-primary">{statusMessage}</p>
        </div>
      )}

      {/* Results */}
      {data && (
        <div className="space-y-3">
          {/* Market Overview */}
          <Card className="border border-border bg-card rounded-sm">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FiTrendingUp className="w-3.5 h-3.5 text-primary" />
                Market Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              {renderMarkdown(data?.market_overview ?? '')}
            </CardContent>
          </Card>

          {/* Recommendations */}
          {recs.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <FiTarget className="w-3.5 h-3.5 text-accent" />
                Recommendations ({recs.length})
              </h3>
              {recs.map((rec, idx) => (
                <RecommendationCard key={`${rec?.symbol ?? ''}-${idx}`} rec={rec} />
              ))}
            </div>
          )}

          {/* General Outlook */}
          <Card className="border border-border bg-card rounded-sm">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <HiEye className="w-3.5 h-3.5 text-yellow-500" />
                General Outlook
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              {renderMarkdown(data?.general_outlook ?? '')}
            </CardContent>
          </Card>

          {/* Meta */}
          <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
            <span>Analysis: {data?.analysis_depth ?? 'N/A'}</span>
            <span>Timestamp: {data?.analysis_timestamp ?? 'N/A'}</span>
          </div>
        </div>
      )}

      {!data && !advisorLoading && !statusMessage && (
        <div className="text-center py-12">
          <HiLightBulb className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Enter stock symbols above to get recommendations</p>
          <p className="text-xs text-muted-foreground mt-1">Or leave blank for general market insights</p>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// History Screen
// ---------------------------------------------------------------------------

function HistoryScreen({
  analysisHistory,
  showSample,
}: {
  analysisHistory: PortfolioAnalysis[]
  showSample: boolean
}) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)

  const historyData: PortfolioAnalysis[] = showSample
    ? [
        SAMPLE_PORTFOLIO_ANALYSIS,
        {
          ...SAMPLE_PORTFOLIO_ANALYSIS,
          analysis_date: '2026-02-12',
          total_change_percent: '+1.23%',
          portfolio_summary: 'Mixed day for the portfolio. Tech stocks retreated slightly while healthcare holdings gained ground. Overall portfolio remains above key moving averages with moderate volatility.',
          timestamp: '2026-02-12T07:00:00Z',
        },
        {
          ...SAMPLE_PORTFOLIO_ANALYSIS,
          analysis_date: '2026-02-11',
          total_change_percent: '-0.45%',
          portfolio_summary: 'Slight pullback driven by broad market weakness. Energy and financial sectors underperformed while defensive positions in consumer staples provided some cushion.',
          timestamp: '2026-02-11T07:00:00Z',
        },
      ]
    : analysisHistory

  const safeHistory = Array.isArray(historyData) ? historyData : []

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Analysis History</h2>
        <p className="text-xs text-muted-foreground">Review past portfolio analyses and track patterns</p>
      </div>

      {safeHistory.length === 0 ? (
        <div className="text-center py-12">
          <HiClock className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No analyses recorded yet</p>
          <p className="text-xs text-muted-foreground mt-1">Run your first analysis from the Dashboard</p>
        </div>
      ) : (
        <div className="space-y-2">
          {safeHistory.map((entry, idx) => {
            const isExpanded = expandedIdx === idx
            const topPerformers = Array.isArray(entry?.top_performers) ? entry.top_performers : []
            const underperformers = Array.isArray(entry?.underperformers) ? entry.underperformers : []
            const marketTrends = Array.isArray(entry?.market_trends) ? entry.market_trends : []

            return (
              <Collapsible key={idx} open={isExpanded} onOpenChange={() => setExpandedIdx(isExpanded ? null : idx)}>
                <Card className="border border-border bg-card rounded-sm">
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between p-3 cursor-pointer hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center">
                          <HiChartBar className="w-4 h-4 text-primary" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-medium text-foreground">{entry?.analysis_date ?? 'Unknown Date'}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1 max-w-md">{(entry?.portfolio_summary ?? '').replace(/\*\*/g, '').slice(0, 80)}...</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={cn('text-[11px] rounded-sm', (entry?.total_change_percent ?? '').startsWith('+') ? 'bg-accent/15 text-accent border-accent/30' : (entry?.total_change_percent ?? '').startsWith('-') ? 'bg-destructive/15 text-destructive border-destructive/30' : 'bg-secondary text-foreground border-border')} variant="outline">
                          {entry?.total_change_percent ?? 'N/A'}
                        </Badge>
                        {isExpanded ? <HiChevronUp className="w-4 h-4 text-muted-foreground" /> : <HiChevronDown className="w-4 h-4 text-muted-foreground" />}
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <Separator />
                    <div className="p-4 space-y-4">
                      <div>
                        <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">Portfolio Summary</p>
                        {renderMarkdown(entry?.portfolio_summary ?? '')}
                      </div>

                      {topPerformers.length > 0 && (
                        <div>
                          <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2 flex items-center gap-1">
                            <HiArrowTrendingUp className="w-3 h-3 text-accent" /> Top Performers
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {topPerformers.map((s, si) => (
                              <StockCard key={si} stock={s} isPositive={true} />
                            ))}
                          </div>
                        </div>
                      )}

                      {underperformers.length > 0 && (
                        <div>
                          <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2 flex items-center gap-1">
                            <HiArrowTrendingDown className="w-3 h-3 text-destructive" /> Underperformers
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {underperformers.map((s, si) => (
                              <StockCard key={si} stock={s} isPositive={false} />
                            ))}
                          </div>
                        </div>
                      )}

                      {marketTrends.length > 0 && (
                        <div>
                          <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1.5">Market Trends</p>
                          <ul className="space-y-1">
                            {marketTrends.map((trend, ti) => (
                              <li key={ti} className="text-xs text-muted-foreground flex items-start gap-2">
                                <span className="w-1 h-1 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                                {trend}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div>
                        <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">Risk Assessment</p>
                        {renderMarkdown(entry?.risk_assessment ?? '')}
                      </div>

                      <div>
                        <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">Outlook</p>
                        {renderMarkdown(entry?.outlook ?? '')}
                      </div>

                      {entry?.email_status && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <HiEnvelope className="w-3 h-3" />
                          {entry.email_status}
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Settings Screen
// ---------------------------------------------------------------------------

function SettingsScreen({
  portfolioSymbols,
  setPortfolioSymbols,
  recipientEmail,
  setRecipientEmail,
  scheduleData,
  executionLogs,
  scheduleLoading,
  onToggleSchedule,
  onTriggerNow,
  onRefreshSchedule,
  reportPrefs,
  setReportPrefs,
  settingsMessage,
  setSettingsMessage,
}: {
  portfolioSymbols: string
  setPortfolioSymbols: (v: string) => void
  recipientEmail: string
  setRecipientEmail: (v: string) => void
  scheduleData: Schedule | null
  executionLogs: ExecutionLog[]
  scheduleLoading: boolean
  onToggleSchedule: () => void
  onTriggerNow: () => void
  onRefreshSchedule: () => void
  reportPrefs: { marketTrends: boolean; riskAssessment: boolean; technicalAnalysis: boolean; newsSentiment: boolean }
  setReportPrefs: (v: { marketTrends: boolean; riskAssessment: boolean; technicalAnalysis: boolean; newsSentiment: boolean }) => void
  settingsMessage: string
  setSettingsMessage: (v: string) => void
}) {
  const safeLogs = Array.isArray(executionLogs) ? executionLogs.slice(0, 5) : []

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Settings</h2>
        <p className="text-xs text-muted-foreground">Configure portfolio, email, schedule, and preferences</p>
      </div>

      {settingsMessage && (
        <div className="flex items-center gap-2 p-2 rounded-sm bg-accent/10 border border-accent/20">
          <HiCheckCircle className="w-3.5 h-3.5 text-accent flex-shrink-0" />
          <p className="text-xs text-accent">{settingsMessage}</p>
        </div>
      )}

      {/* Portfolio Configuration */}
      <Card className="border border-border bg-card rounded-sm">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiChartBar className="w-3.5 h-3.5 text-primary" />
            Portfolio Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <Label className="text-xs text-muted-foreground mb-1 block">Stock Symbols (comma-separated)</Label>
          <div className="flex gap-2">
            <Input
              value={portfolioSymbols}
              onChange={(e) => setPortfolioSymbols(e.target.value)}
              placeholder="AAPL, MSFT, GOOGL, NVDA, TSLA"
              className="h-8 text-sm rounded-sm bg-input border-border text-foreground placeholder:text-muted-foreground flex-1"
            />
            <Button
              size="sm"
              onClick={() => setSettingsMessage('Portfolio symbols saved')}
              className="h-8 text-xs rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Email Settings */}
      <Card className="border border-border bg-card rounded-sm">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiEnvelope className="w-3.5 h-3.5 text-accent" />
            Email Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <Label className="text-xs text-muted-foreground mb-1 block">Report Recipient Email</Label>
          <div className="flex gap-2">
            <Input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="investor@email.com"
              className="h-8 text-sm rounded-sm bg-input border-border text-foreground placeholder:text-muted-foreground flex-1"
            />
            <Button
              size="sm"
              onClick={() => setSettingsMessage('Email saved')}
              className="h-8 text-xs rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Management */}
      <Card className="border border-border bg-card rounded-sm">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiClock className="w-3.5 h-3.5 text-yellow-500" />
              Schedule Management
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefreshSchedule}
              disabled={scheduleLoading}
              className="h-6 w-6 p-0 rounded-sm text-muted-foreground hover:text-foreground"
            >
              <HiArrowPath className={cn('w-3.5 h-3.5', scheduleLoading && 'animate-spin')} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-3">
          {scheduleData ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-2 rounded-sm bg-secondary border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase">Status</p>
                  <Badge className={cn('text-[11px] rounded-sm mt-0.5', scheduleData.is_active ? 'bg-accent/15 text-accent border-accent/30' : 'bg-destructive/15 text-destructive border-destructive/30')} variant="outline">
                    {scheduleData.is_active ? 'Active' : 'Paused'}
                  </Badge>
                </div>
                <div className="p-2 rounded-sm bg-secondary border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase">Schedule</p>
                  <p className="text-xs font-medium text-foreground mt-0.5">
                    {scheduleData.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'N/A'}
                  </p>
                </div>
                <div className="p-2 rounded-sm bg-secondary border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase">Next Run</p>
                  <p className="text-xs font-medium text-foreground mt-0.5">
                    {scheduleData.next_run_time ? new Date(scheduleData.next_run_time).toLocaleString() : 'N/A'}
                  </p>
                </div>
                <div className="p-2 rounded-sm bg-secondary border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase">Timezone</p>
                  <p className="text-xs font-medium text-foreground mt-0.5">{scheduleData.timezone ?? 'UTC'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={onToggleSchedule}
                  disabled={scheduleLoading}
                  variant="outline"
                  className="h-7 text-xs rounded-sm border-border"
                >
                  {scheduleData.is_active ? (
                    <><HiPause className="w-3 h-3 mr-1" /> Pause</>
                  ) : (
                    <><HiPlay className="w-3 h-3 mr-1" /> Resume</>
                  )}
                </Button>
                <Button
                  size="sm"
                  onClick={onTriggerNow}
                  disabled={scheduleLoading}
                  className="h-7 text-xs rounded-sm bg-accent hover:bg-accent/90 text-accent-foreground"
                >
                  <HiBolt className="w-3 h-3 mr-1" /> Run Now
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 py-4 justify-center">
              {scheduleLoading ? (
                <><Loader2 className="w-4 h-4 animate-spin text-primary" /><span className="text-xs text-muted-foreground">Loading schedule...</span></>
              ) : (
                <span className="text-xs text-muted-foreground">Schedule data unavailable</span>
              )}
            </div>
          )}

          {/* Execution Logs */}
          {safeLogs.length > 0 && (
            <div>
              <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2">Recent Executions</p>
              <div className="space-y-1">
                {safeLogs.map((log, idx) => (
                  <div key={log?.id ?? idx} className="flex items-center justify-between p-2 rounded-sm bg-secondary/50 border border-border">
                    <div className="flex items-center gap-2">
                      {log?.success ? (
                        <HiCheckCircle className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                      ) : (
                        <HiXCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
                      )}
                      <span className="text-xs text-foreground">
                        {log?.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={cn('text-[10px] rounded-sm', log?.success ? 'bg-accent/15 text-accent border-accent/30' : 'bg-destructive/15 text-destructive border-destructive/30')} variant="outline">
                        {log?.success ? 'Success' : 'Failed'}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">Attempt {log?.attempt ?? '?'}/{log?.max_attempts ?? '?'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Preferences */}
      <Card className="border border-border bg-card rounded-sm">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiAdjustmentsHorizontal className="w-3.5 h-3.5 text-primary" />
            Analysis Preferences
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">Select report sections to include</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-2.5">
          <div className="flex items-center gap-2">
            <Checkbox
              id="pref-trends"
              checked={reportPrefs.marketTrends}
              onCheckedChange={(checked) => setReportPrefs({ ...reportPrefs, marketTrends: checked === true })}
            />
            <Label htmlFor="pref-trends" className="text-xs text-foreground cursor-pointer">Market Trends</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="pref-risk"
              checked={reportPrefs.riskAssessment}
              onCheckedChange={(checked) => setReportPrefs({ ...reportPrefs, riskAssessment: checked === true })}
            />
            <Label htmlFor="pref-risk" className="text-xs text-foreground cursor-pointer">Risk Assessment</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="pref-tech"
              checked={reportPrefs.technicalAnalysis}
              onCheckedChange={(checked) => setReportPrefs({ ...reportPrefs, technicalAnalysis: checked === true })}
            />
            <Label htmlFor="pref-tech" className="text-xs text-foreground cursor-pointer">Technical Analysis</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="pref-news"
              checked={reportPrefs.newsSentiment}
              onCheckedChange={(checked) => setReportPrefs({ ...reportPrefs, newsSentiment: checked === true })}
            />
            <Label htmlFor="pref-news" className="text-xs text-foreground cursor-pointer">News Sentiment</Label>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard')

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Portfolio settings
  const [portfolioSymbols, setPortfolioSymbols] = useState('AAPL, MSFT, GOOGL, NVDA, TSLA, DIS')
  const [recipientEmail, setRecipientEmail] = useState('')

  // Analysis state
  const [lastAnalysis, setLastAnalysis] = useState<PortfolioAnalysis | null>(null)
  const [analysisHistory, setAnalysisHistory] = useState<PortfolioAnalysis[]>([])
  const [portfolioLoading, setPortfolioLoading] = useState(false)

  // Advisor state
  const [advisorResults, setAdvisorResults] = useState<AdvisorResults | null>(null)
  const [advisorLoading, setAdvisorLoading] = useState(false)
  const [advisorInput, setAdvisorInput] = useState('')
  const [analysisDepth, setAnalysisDepth] = useState<'quick' | 'deep'>('deep')

  // Schedule state
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)

  // Status & messages
  const [statusMessage, setStatusMessage] = useState('')
  const [settingsMessage, setSettingsMessage] = useState('')

  // Report preferences
  const [reportPrefs, setReportPrefs] = useState({
    marketTrends: true,
    riskAssessment: true,
    technicalAnalysis: true,
    newsSentiment: true,
  })

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Clear settings message after delay
  useEffect(() => {
    if (settingsMessage) {
      const timer = setTimeout(() => setSettingsMessage(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [settingsMessage])

  // Clear status message after delay
  useEffect(() => {
    if (statusMessage && !portfolioLoading && !advisorLoading) {
      const timer = setTimeout(() => setStatusMessage(''), 4000)
      return () => clearTimeout(timer)
    }
  }, [statusMessage, portfolioLoading, advisorLoading])

  // Load schedule data on mount
  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true)
    try {
      const result = await getSchedule(SCHEDULE_ID)
      if (result.success && result.schedule) {
        setScheduleData(result.schedule)
      }
      const logsResult = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (logsResult.success) {
        setExecutionLogs(logsResult.executions)
      }
    } catch {
      // silently handle
    }
    setScheduleLoading(false)
  }, [])

  useEffect(() => {
    loadSchedule()
  }, [loadSchedule])

  // Portfolio Analysis Agent call
  const runPortfolioAnalysis = async () => {
    setPortfolioLoading(true)
    setStatusMessage('Running portfolio analysis...')
    setActiveAgentId(PORTFOLIO_AGENT_ID)
    const emailPart = recipientEmail ? ` Send the report to ${recipientEmail}.` : ''
    const message = `Analyze my stock portfolio with these holdings: ${portfolioSymbols}.${emailPart} Include market trends, risk assessment, and outlook.`
    try {
      const result = await callAIAgent(message, PORTFOLIO_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result as unknown as PortfolioAnalysis | undefined
        if (data) {
          const analysisEntry: PortfolioAnalysis = {
            portfolio_summary: data.portfolio_summary ?? '',
            total_change_percent: data.total_change_percent ?? '',
            top_performers: Array.isArray(data.top_performers) ? data.top_performers : [],
            underperformers: Array.isArray(data.underperformers) ? data.underperformers : [],
            market_trends: Array.isArray(data.market_trends) ? data.market_trends : [],
            risk_assessment: data.risk_assessment ?? '',
            outlook: data.outlook ?? '',
            email_status: data.email_status ?? '',
            analysis_date: data.analysis_date ?? new Date().toISOString().split('T')[0],
            timestamp: new Date().toISOString(),
          }
          setLastAnalysis(analysisEntry)
          setAnalysisHistory(prev => [analysisEntry, ...prev])
          setStatusMessage('Analysis complete!')
        } else {
          setStatusMessage('Analysis returned empty data.')
        }
      } else {
        setStatusMessage('Analysis failed. Please try again.')
      }
    } catch {
      setStatusMessage('Analysis failed. Please try again.')
    }
    setActiveAgentId(null)
    setPortfolioLoading(false)
  }

  // Investment Advisor Agent call
  const getInvestmentInsights = async () => {
    setAdvisorLoading(true)
    setStatusMessage('Analyzing markets...')
    setActiveAgentId(ADVISOR_AGENT_ID)
    const depthInstruction = analysisDepth === 'deep' ? 'Provide deep, exhaustive analysis.' : 'Provide quick, concise insights.'
    const stocksText = advisorInput.trim() ? `Analyze these stocks: ${advisorInput}` : 'Provide general market recommendations for promising investments'
    const message = `${stocksText}. ${depthInstruction}`
    try {
      const result = await callAIAgent(message, ADVISOR_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result as unknown as AdvisorResults | undefined
        if (data) {
          setAdvisorResults({
            market_overview: data.market_overview ?? '',
            recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
            general_outlook: data.general_outlook ?? '',
            analysis_timestamp: data.analysis_timestamp ?? '',
            analysis_depth: data.analysis_depth ?? analysisDepth,
          })
          setStatusMessage('')
        } else {
          setStatusMessage('No data returned.')
        }
      } else {
        setStatusMessage('Failed to get insights. Please try again.')
      }
    } catch {
      setStatusMessage('Failed to get insights. Please try again.')
    }
    setActiveAgentId(null)
    setAdvisorLoading(false)
  }

  // Schedule actions
  const handleToggleSchedule = async () => {
    if (!scheduleData) return
    setScheduleLoading(true)
    try {
      if (scheduleData.is_active) {
        await pauseSchedule(SCHEDULE_ID)
      } else {
        await resumeSchedule(SCHEDULE_ID)
      }
      await loadSchedule()
    } catch {
      // silently handle
    }
    setScheduleLoading(false)
  }

  const handleTriggerNow = async () => {
    setScheduleLoading(true)
    setSettingsMessage('Triggering analysis...')
    try {
      await triggerScheduleNow(SCHEDULE_ID)
      setSettingsMessage('Analysis triggered successfully')
      await loadSchedule()
    } catch {
      setSettingsMessage('Failed to trigger analysis')
    }
    setScheduleLoading(false)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />
      <div className="flex-1 flex flex-col min-h-0">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/50">
          <div className="flex items-center gap-2">
            {activeAgentId && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-sm bg-primary/10 border border-primary/20">
                <Loader2 className="w-3 h-3 animate-spin text-primary" />
                <span className="text-[10px] text-primary font-medium">
                  {activeAgentId === PORTFOLIO_AGENT_ID ? 'Portfolio Analysis' : 'Investment Advisor'} running
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={showSample}
              onCheckedChange={setShowSample}
            />
          </div>
        </div>
        {/* Main Content */}
        <ScrollArea className="flex-1">
          <div className="p-6 max-w-4xl">
            {activeScreen === 'dashboard' && (
              <DashboardScreen
                lastAnalysis={lastAnalysis}
                portfolioLoading={portfolioLoading}
                portfolioSymbols={portfolioSymbols}
                statusMessage={activeScreen === 'dashboard' ? statusMessage : ''}
                onRunAnalysis={runPortfolioAnalysis}
                onNavigate={setActiveScreen}
                showSample={showSample}
              />
            )}
            {activeScreen === 'advisor' && (
              <AdvisorScreen
                advisorResults={advisorResults}
                advisorLoading={advisorLoading}
                advisorInput={advisorInput}
                setAdvisorInput={setAdvisorInput}
                analysisDepth={analysisDepth}
                setAnalysisDepth={setAnalysisDepth}
                statusMessage={activeScreen === 'advisor' ? statusMessage : ''}
                onGetInsights={getInvestmentInsights}
                showSample={showSample}
              />
            )}
            {activeScreen === 'history' && (
              <HistoryScreen
                analysisHistory={analysisHistory}
                showSample={showSample}
              />
            )}
            {activeScreen === 'settings' && (
              <SettingsScreen
                portfolioSymbols={portfolioSymbols}
                setPortfolioSymbols={setPortfolioSymbols}
                recipientEmail={recipientEmail}
                setRecipientEmail={setRecipientEmail}
                scheduleData={scheduleData}
                executionLogs={executionLogs}
                scheduleLoading={scheduleLoading}
                onToggleSchedule={handleToggleSchedule}
                onTriggerNow={handleTriggerNow}
                onRefreshSchedule={loadSchedule}
                reportPrefs={reportPrefs}
                setReportPrefs={setReportPrefs}
                settingsMessage={settingsMessage}
                setSettingsMessage={setSettingsMessage}
              />
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
