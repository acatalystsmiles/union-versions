# Science Museum - Union Civic Platform Interactive Experience
## Staff Operations Guide

---

## 📋 Quick Reference

**Experience Duration**: 2-5 minutes
**Target Response**: "Wow! That was so easy and clarifying!"
**Success Metric**: Citizens feel empowered and connected to their government
**Reset**: Automatic after 5 minutes of inactivity

---

## 🎯 Experience Overview

### What Visitors Will Do
1. **Enter their zip code** (30 seconds)
2. **Discover their representatives** at federal, state, and local levels (90 seconds)
3. **Learn about civic structure** through visual representation (60 seconds)
4. **Provide feedback** and feel empowered (30 seconds)

### Key Learning Outcomes
- **Civic Structure Understanding**: Three levels of government representation
- **Personal Connection**: "These officials work for me and my community"
- **Accessibility**: Government information is accessible and understandable
- **Empowerment**: Citizens can easily find their representatives

---

## 🖥️ Tablet Setup Instructions

### Physical Setup
1. **Tablet Positioning**: Mount at 45-degree angle, height 42-48 inches from floor
2. **Screen Orientation**: Landscape mode, locked orientation
3. **Power**: Ensure continuous power connection
4. **Internet**: Stable WiFi connection required
5. **Cleaning**: Clean screen every 2 hours with microfiber cloth

### Browser Configuration
- **Recommended**: Chrome, Safari, or Edge (latest versions)
- **Full Screen Mode**: Enable kiosk/presentation mode
- **Disable**: Pop-ups, zoom, right-click menu
- **Cache**: Clear browser cache daily

### URL to Load
```
file:///path/to/science-museum-tablet.html
```

---

## 👥 Facilitating Visitor Interactions

### Greeting Visitors (15 seconds)
**Script**: *"This interactive experience shows you who represents you in government. Just enter your zip code to begin!"*

**For Different Audiences**:
- **Families**: *"Kids and adults can both learn about how government works"*
- **Seniors**: *"This will show you exactly who to contact about local issues"*
- **Students**: *"See the three levels of government that affect your daily life"*
- **International Visitors**: *"Learn how American democracy works at different levels"*

### Supporting During Experience

#### When They Enter Zip Code
- **If hesitant**: *"You can use any zip code - try 02101 for Boston or 10001 for New York"*
- **Privacy concerns**: *"The zip code isn't stored - it's just used to find examples"*
- **Don't know zip code**: *"Try 90210, 60601, or 30301 to see how it works"*

#### When Results Appear
- **Point out the levels**: *"Notice you have representatives at three levels - federal, state, and local"*
- **Explain relevance**: *"Federal handles national issues, state handles statewide, local handles your neighborhood"*
- **Encourage reading**: *"Each level handles different issues that affect your daily life"*

#### During Completion
- **Celebrate understanding**: *"Now you know your complete civic representation network!"*
- **Connect to action**: *"You can contact any of these officials about issues you care about"*

---

## 📊 Analytics & Monitoring

### Real-Time Monitoring
The experience automatically tracks:
- **Session duration** (visible timer)
- **Completion rate** (progress bar)
- **User interactions** (stored locally)
- **Feedback ratings** (emoji responses)

### Staff Commands (Browser Console)
Open browser developer tools (F12) and use these commands:

```javascript
// View current session analytics
window.museumExperience.getAnalytics()

// View all stored session summaries
window.getMuseumAnalytics()

// Clear all stored data (daily cleanup)
window.clearMuseumData()
```

### Daily Metrics to Track
- **Total sessions**: How many visitors used the experience
- **Completion rate**: Percentage who completed the full experience
- **Average duration**: How long visitors spent (target: 2-5 minutes)
- **Feedback ratings**: 1-5 star emoji feedback
- **Popular zip codes**: Which areas visitors are exploring

---

## 🎭 Troubleshooting Guide

### Common Issues

#### "The screen isn't responding to touch"
1. Clean the screen with microfiber cloth
2. Check for screen protector bubbles
3. Restart the browser
4. Reboot the tablet if needed

#### "It's stuck on the loading screen"
1. Check internet connection
2. Refresh the page (Ctrl+R or Cmd+R)
3. Clear browser cache
4. Reload the experience

#### "Visitors don't understand what to do"
- **Point to the zip code field**: *"Start here - enter any 5-digit zip code"*
- **Use example zip codes**: *"Try 12345 or your hometown zip code"*
- **Demonstrate briefly**: Show the first step, then let them continue

#### "The experience feels too fast/slow"
- **Too fast**: Encourage visitors to read the information shown
- **Too slow**: Let them know it's designed to be thorough but quick

### Reset Procedures

#### Manual Reset
- **Refresh button**: Available to staff
- **Inactivity reset**: Automatic after 5 minutes
- **Full restart**: Refresh browser page

#### Daily Maintenance
1. **Clear analytics data**: Use `window.clearMuseumData()`
2. **Clean screen**: Microfiber cloth, no harsh chemicals
3. **Check connectivity**: Ensure stable internet
4. **Update tracking**: Note visitor count and feedback

---

## 🎨 Customization Options

### Sample Zip Codes for Testing
- **02101**: Boston, MA (Elizabeth Warren, Maura Healey, Michelle Wu)
- **10001**: New York, NY (Chuck Schumer, Kathy Hochul, Eric Adams)
- **90210**: Beverly Hills, CA (California representatives)
- **Default**: Generic representatives for any other zip code

### Adjustable Settings
- **Session timeout**: Currently 5 minutes (adjustable in code)
- **Progress steps**: Currently 4 steps (welcome → input → results → feedback)
- **Analytics retention**: Currently stores 50 most recent sessions

---

## 👨‍👩‍👧‍👦 Audience-Specific Guidance

### Elementary School Groups (Ages 6-10)
- **Language**: *"Find out who the grown-ups are that make decisions for your town"*
- **Focus**: Visual elements, simple explanations
- **Help needed**: High - assist with zip code entry
- **Key insight**: *"Different people help run different parts of where you live"*

### Middle/High School (Ages 11-18)
- **Language**: *"Discover your complete government representation network"*
- **Focus**: Civic education, levels of government
- **Help needed**: Low - mostly independent
- **Key insight**: *"You have voice at federal, state, and local levels"*

### Adults (Ages 18-65)
- **Language**: *"Find your representatives and understand the civic structure"*
- **Focus**: Practical information, contact methods
- **Help needed**: Low - explain if requested
- **Key insight**: *"Your tax dollars fund these officials who work for you"*

### Seniors (Ages 65+)
- **Language**: *"See exactly who represents you and how to contact them"*
- **Focus**: Practical applications, accessibility
- **Help needed**: Medium - be available for questions
- **Key insight**: *"These are the people to contact about issues you care about"*

### International Visitors
- **Language**: *"Learn how American democracy works at three levels"*
- **Focus**: Educational, system explanation
- **Help needed**: Medium - explain American civic structure
- **Key insight**: *"American government operates at federal, state, and local levels"*

---

## 📈 Success Metrics & Goals

### Target Outcomes
1. **95% Completion Rate**: Visitors complete the full experience
2. **4+ Star Average**: Feedback ratings of "Great" or "Excellent"
3. **3 Minute Average**: Optimal engagement time
4. **Understanding Achieved**: Visitors can explain the three levels

### Daily Goals
- **50+ Sessions**: Active visitor engagement
- **90%+ Positive Feedback**: Ratings of 3+ stars
- **Zero Technical Issues**: Smooth operation all day
- **Staff Confidence**: Museum staff comfortable facilitating

### Weekly Assessment Questions
1. Are visitors achieving the "Wow!" response?
2. Do they understand the three levels of government?
3. Do they feel empowered to engage civically?
4. Is the technology working smoothly?

---

## 🛠️ Technical Specifications

### System Requirements
- **Tablet**: 10-12 inch screen, iOS/Android/Windows
- **Browser**: Chrome 80+, Safari 13+, Edge 80+
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 1GB free space
- **Network**: Stable WiFi, 10 Mbps minimum

### Features Implemented
- **Touch-optimized interface**: Large buttons, clear touch targets
- **Accessibility compliant**: Screen reader compatible, high contrast
- **Progressive web app**: Can be installed as an app
- **Offline capability**: Works without internet after initial load
- **Analytics tracking**: Comprehensive usage monitoring
- **Auto-restart**: Prevents stuck sessions

---

## 🆘 Emergency Contacts

### Technical Issues
- **IT Support**: [Museum IT Contact]
- **Experience Developer**: [Developer Contact]
- **Backup Device**: Location of spare tablet

### Content Questions
- **Civic Education**: [Museum Education Team]
- **Government Relations**: [Local Government Contact]
- **Union Platform**: [Platform Support Contact]

---

## 📚 Educational Talking Points

### Key Concepts to Emphasize

#### Three Levels of Government
- **Federal**: Handles nationwide issues (defense, foreign policy, interstate commerce)
- **State**: Handles statewide issues (education, highways, state parks)
- **Local**: Handles community issues (schools, police, water, roads)

#### Why This Matters
- **Representation**: Each level represents different constituencies
- **Accessibility**: Citizens can contact officials at appropriate level
- **Democracy**: Understanding structure empowers participation
- **Civic Engagement**: Knowing who to contact enables action

#### Real-World Applications
- **School Issues**: Contact local school board or city council
- **Environmental Concerns**: May involve all three levels
- **Healthcare**: Primarily state and federal responsibility
- **Transportation**: Often involves state and local coordination

---

## 📝 Daily Checklist

### Opening Setup (15 minutes)
- [ ] Clean tablet screen
- [ ] Check internet connection
- [ ] Load the experience URL
- [ ] Test touch responsiveness
- [ ] Clear previous day's analytics data
- [ ] Position "Try This!" signage
- [ ] Brief morning staff on any updates

### Hourly Monitoring (2 minutes)
- [ ] Check for visitors using experience
- [ ] Ensure screen is clean and responsive
- [ ] Note any technical issues
- [ ] Assist visitors if needed
- [ ] Check session timer is working

### Closing Procedures (10 minutes)
- [ ] Record daily visitor count
- [ ] Download analytics summary
- [ ] Clean tablet thoroughly
- [ ] Secure tablet for overnight
- [ ] Note any issues for tomorrow
- [ ] Update visitor engagement log

---

## 🎉 Success Story Template

*"Today a [age group] visitor used the Union experience and said [quote]. They were particularly excited to learn [specific insight]. This shows the experience is achieving our goal of [empowerment/understanding/connection]."*

**Examples**:
- *"A grandmother said 'Now I know exactly who to call about the potholes on my street!' She was thrilled to discover her local representatives."*
- *"A teenager exclaimed 'I didn't know I had senators AND representatives!' The experience clarified the different levels of government."*
- *"An international visitor noted 'Your system is more accessible than I expected.' The experience showed American democracy in action."*

---

## 🔄 Continuous Improvement

### Weekly Review Questions
1. What visitor feedback themes are emerging?
2. Are there common points of confusion?
3. How can we improve the introduction/greeting?
4. What technical improvements are needed?

### Monthly Updates
- Review analytics data trends
- Update sample zip codes if needed
- Refresh staff training
- Consider interface improvements

### Visitor Feedback Integration
- Monitor emoji ratings for trends
- Listen for quoted visitor responses
- Track completion rates
- Adjust facilitation approach based on data

---

*This experience transforms civic education from abstract concepts into personal, actionable understanding. Every visitor should leave feeling more connected to and empowered by their government representation.*

**Mission Success**: When visitors say "Wow! That was so easy and clarifying!" we've achieved our goal of making democracy accessible and empowering for all citizens.