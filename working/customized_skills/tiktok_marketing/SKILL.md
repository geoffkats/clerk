---
name: tiktok-marketing
description: >
  TikTok Marketing and browser-first posting automation for CoPaw.
  Generate viral content ideas, write hooks/captions/scripts, and dispatch
  TikTok publish jobs through a local outbox/archive Ghost Injection workflow.
  Tracks Saved API Fee per successful publish in Mission Control.
trigger_phrases:
  - "post to tiktok"
  - "publish via browser"
  - "ghost inject tiktok"
  - "outbox to archive"
  - "saved api fee"
  - "create tiktok video"
  - "tiktok content strategy"
  - "generate tiktok captions"
  - "tiktok hashtag research"
  - "schedule tiktok post"
  - "tiktok viral content"
  - "tiktok trending sounds"
  - "analyze tiktok performance"
  - "tiktok audience insights"
  - "create viral tiktok script"
---

# TikTok Marketing & Viral Content Automation

Automate TikTok marketing with AI content generation and browser-first publishing.

## Primary Posting Mode

Use **Ghost Injection (Browser Agent)** as the default posting path:
- Queue publish jobs to: `C:\Users\User\.copaw\scripts\social_media\outbox\tiktok`
- Browser agent posts through TikTok web UI
- On success, move job to: `C:\Users\User\.copaw\scripts\social_media\archive\tiktok`
- Log a `Saved API Fee` event for Mission Control ROI tracking

Use official API as optional fallback only.

## Features

### 🎬 Content Generation
- **Viral Script Writing**: Generate 15-60 second video scripts optimized for TikTok's algorithm
- **Hook Engineering**: Create attention-grabbing first 3 seconds (critical for TikTok)
- **Caption Writing**: Craft engaging captions with emojis and CTAs
- **Hashtag Research**: Find trending hashtags relevant to your niche

### 📊 Analytics & Insights
- **Performance Tracking**: Monitor views, likes, comments, shares, completion rate
- **Audience Demographics**: Analyze viewer age, gender, location, interests
- **Trend Analysis**: Identify trending sounds, hashtags, and content formats in real-time
- **Competitor Benchmarking**: Compare your performance against similar creators

### 📱 Posting & Scheduling
- **Ghost Injection Upload**: Browser-based posting through TikTok web UI
- **Schedule Posts**: Plan content for optimal posting times (peak engagement hours)
- **Batch Publishing**: Schedule multiple videos in bulk
- **Draft Management**: Save and organize video drafts before publishing

### 🎯 Targeting & Optimization
- **Audience Segmentation**: Create content for specific audience segments
- **A/B Testing**: Test different captions, thumbnails, and posting times
- **Engagement Optimization**: AI suggests best captions and hashtag combinations
- **Niche Positioning**: Establish authority in your industry through strategic content

## Usage Examples

### Generate Viral Script
```
Agent: "Create a 30-second TikTok script about AI marketing for B2B SaaS startups"

Response:
[0-3s] Hook: "Most SaaS founders waste $10K/month on ads that don't work 🚨"
[3-15s] Problem: "They don't have AI automating their campaigns..."
[15-25s] Solution: "CoPaw does all of this in 1 platform"
[25-30s] CTA: "Try free for 14 days - link in bio"

Trending sounds: "Look at me now", "Never Gonna Give You Up"
Best posting times: Tuesday 10am, Wednesday 8pm, Friday 2pm
```

### Write Engaging Caption
```
Agent: "Write a TikTok caption for a video about marketing automation"

Response:
"POV: Your marketing team is now an AI 🤖

Tag someone who needs to see this 👇
#MarketingAutomation #SaaS #AI #StartupLife
```

### Research Trending Hashtags
```
Agent: "Find trending TikTok hashtags for tech/startup content"

Response:
🔥 TRENDING (>500M views):
#TechTok #StartupLife #SaaS #AI

🚀 RISING (100M-500M):
#MarketingAutomation #FounderLife #IndieHackers

💡 NICHE (10M-100M):
#SaaS #B2B #TechStartup #DevTools
```

### Schedule Posts
```
Agent: "Schedule 5 TikTok videos for next week"

Response:
✓ Video 1: Posted Tuesday 10:30am (Peak engagement time)
✓ Video 2: Posted Wednesday 8:15pm (Evening viewers)
✓ Video 3: Posted Thursday 9:00am (Morning commute)
✓ Video 4: Posted Friday 2:45pm (Afternoon scroll)
✓ Video 5: Posted Saturday 7:00pm (Weekend entertainment)
```

## Configuration

### TikTok Business Account Settings
```json
{
  "tiktok_business_account": {
    "username": "your_tiktok_handle",
    "access_token": "your_api_access_token",
    "business_account_id": "your_account_id",
    "api_version": "v1"
  },
  "posting": {
    "optimal_posting_times": ["10:00", "14:00", "19:00", "20:30"],
    "max_videos_per_day": 5,
    "auto_optimize_captions": true,
    "auto_suggest_hashtags": true
  },
  "content": {
    "video_duration_min": 15,
    "video_duration_max": 60,
    "min_caption_length": 20,
    "max_caption_length": 150,
    "enable_trending_sounds": true
  },
  "analytics": {
    "track_completion_rate": true,
    "track_audience_retention": true,
    "track_share_metrics": true,
    "daily_performance_report": true
  }
}
```

### Local Runtime Requirements
- Chrome with remote debugging enabled
- CoPaw browser automation runtime
- Local outbox/archive directories under `scripts\social_media`
- Optional: TikTok API credentials for fallback mode

## Implementation Methods

### 1. Browser-First Ghost Injection (Default)
Use local browser automation to post as a normal user flow:
- Prepare publish job JSON in outbox
- Open/attach browser session
- Navigate TikTok upload page
- Upload video + set caption/hashtags
- Publish and archive successful job
- Log per-post savings event

### 2. TikTok API (Fallback)
Use only when browser automation is unavailable.

### 3. TikTok SDK Integration (Optional)
```python
from tiktok_sdk import TikTokClient

client = TikTokClient(
    business_account_id="your_account_id",
    access_token="your_token"
)

# Post video
response = client.upload_video(
    video_path="path/to/video.mp4",
    caption="Your caption here",
    hashtags=["#tiktok", "#marketing"],
    post_time="2026-03-10 14:30:00"
)
```

### 4. Browser Automation Notes
- Prefer stable selectors and post-click verification
- Retry failed UI steps with bounded backoff
- Store evidence (snapshot/screenshot) for auditability

## Metrics & KPIs

### Engagement Metrics
- **View Rate**: Total views / followers
- **Completion Rate**: % of viewers who watch full video
- **Like Rate**: Likes / views
- **Share Rate**: Shares / views
- **Comment Rate**: Comments / views

### Growth Metrics
- **New Followers**: Daily follower growth
- **Audience Retention**: % of video watched on average
- **Viral Score**: Based on 24-hour engagement trajectory
- **Trend Confidence**: Likelihood content will go viral

### Best Practices
- Post consistently (3-5 times per week minimum)
- Use trending sounds within 24 hours of release
- Reply to all comments in first 2 hours
- Test different content formats (duets, stitches, challenges)
- Hook viewers in first 3 seconds (critical!)
- End with strong CTA (link in bio, follow, etc.)

## Integration with CoPaw

This skill integrates with:
- **Marketing Agent**: Coordinated campaigns across TikTok + Email + SMS
- **Content Calendar**: Plan and schedule content
- **Analytics Dashboard**: Track audience growth and engagement
- **Email Marketing**: Drive traffic from TikTok to email lists
- **UTM Tracking**: Measure TikTok traffic to landing pages
- **Mission Control ROI**: Track `Saved API Fee` by archive events

## Limitations & Considerations

⚠️ **API Limitations** (fallback mode only):
- TikTok API limits: 100 requests/5 minutes
- Video upload size: Max 287.6 MB
- Supported formats: MP4, MOV, AVI, WEBM
- Minimum video length: 3 seconds

⚠️ **Posting Rules**:
- Maximum 5 videos per day per account
- Content must follow TikTok Community Guidelines
- No duplicate content within 24 hours
- Account must be verified or have 1000+ followers for some features

⚠️ **Analytics Delay**:
- Real-time data available after 15-30 minutes post
- Full analytics available after 24 hours

## References

See `/references/` folder for:
- `tiktok-api-guide.md` - Complete API documentation
- `viral-hooks-framework.md` - Science behind viral TikTok hooks
- `content-calendar-template.md` - Monthly content planning
- `posting-schedule-optimization.md` - Best times to post by timezone
- `tiktok-seo-guide.md` - Algorithm optimization techniques
