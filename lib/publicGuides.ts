export const guides = [
  {
    "coach": "ai-fitness-coach",
    "slug": "ai-workout-generator",
    "title": "AI Workout Generator for a Busy Week",
    "summary": "Turn a short list of available days, equipment and time limits into a workout schedule you can check before you start.",
    "sections": [
      [
        "Set a hard stop",
        "If you have 30 minutes between meetings, changing clothes and setting up might take ten. Give the coach the 20 minutes you actually have. Include time for breaks and putting things away."
      ],
      [
        "Check the arithmetic",
        "A five-minute warm-up, four three-minute blocks with three one-minute breaks and a five-minute finish take 25 minutes. To fit 20, ask for two five-minute blocks between the warm-up and finish, with breaks included in those blocks. Keep necessary breaks."
      ]
    ],
    "prompt": "Plan a 20-minute session with a minute-by-minute timeline. Include transitions and show the total. Ask about my experience first.",
    "article": false
  },
  {
    "coach": "ai-fitness-coach",
    "slug": "home-workout-planner",
    "title": "Home Workout Planner for Small Spaces",
    "summary": "Build a home routine around the floor space, noise limits and equipment you actually have.",
    "sections": [
      [
        "Describe the room",
        "A living room with a sleeping child next door calls for different choices than a garage. List quiet hours, the clear area you have, whether you can use the floor and what equipment is within reach."
      ],
      [
        "Do a setup check",
        "Read the draft once just for equipment. If a move requires a bench you do not own, flag it before saving. Group standing activities together if getting the mat out twice would interrupt the session."
      ]
    ],
    "prompt": "I have a mat-sized space, no weights and 15 minutes. Keep it quiet, with no jumping. Tell me what I need to set up before I begin.",
    "article": false
  },
  {
    "coach": "ai-fitness-coach",
    "slug": "workout-log",
    "title": "Workout Log for Sets, Reps and Time",
    "summary": "Keep a useful workout history by separating what you planned from what you finished.",
    "sections": [
      [
        "Choose the right unit",
        "For a bodyweight exercise, record repetitions for each set. For a timed hold, note seconds. For a weighted movement, include the unit and whether the weight describes one dumbbell or the pair."
      ],
      [
        "Make next week easier to compare",
        "A log that reads ‘rows, 8 and 7 reps, 10 lb per hand, second set interrupted’ tells you why the numbers differ. Save the session in My Workouts and bring that note to the next review."
      ]
    ],
    "prompt": "Turn my notes into a log with planned and completed sets. Leave missing values blank and flag anything you need me to clarify.",
    "article": false
  },
  {
    "coach": "ai-budgeting-coach",
    "slug": "ai-budget-planner",
    "title": "AI Budget Planner for Monthly Expenses",
    "summary": "Draft a monthly plan using sample numbers, then replace them with your own totals in My Budget.",
    "sections": [
      [
        "Start with a rough draft",
        "For an illustrative $4,000 month, try $1,600 for housing, $600 for food, $400 for transportation, $900 for other bills and $300 for a Safety Reserve. That leaves $200 unassigned."
      ],
      [
        "Look for expenses hiding in totals",
        "If the $900 already covers an annual membership due this month, do not enter the membership again. Break out the larger category and make sure its parts still add to $900."
      ]
    ],
    "prompt": "Check my draft for double counting. Show the sum of the planned amounts and how much income remains unassigned.",
    "article": false
  },
  {
    "coach": "ai-budgeting-coach",
    "slug": "manual-expense-tracker",
    "title": "Manual Expense Tracker Without Bank Linking",
    "summary": "Use My Budget to record spending by hand and reconcile purchases without sharing bank credentials.",
    "sections": [
      [
        "Split a mixed receipt",
        "A $63 store trip might include $48 for groceries and $15 for cleaning supplies. Record the two amounts in their categories. Adding the full receipt as a third entry would double your spending."
      ],
      [
        "Reconcile one day at a time",
        "Compare the day’s entries to your receipts. Two $15 entries could be separate purchases. Check the store and date before you remove one. Use rounded sample figures in chat if you prefer."
      ]
    ],
    "prompt": "My receipt totals $63. I entered $48 and $12. Find the difference and ask me where it belongs.",
    "article": false
  },
  {
    "coach": "ai-budgeting-coach",
    "slug": "budget-rollover",
    "title": "Budget Rollover Calculator Example",
    "summary": "See how last month’s spending changes this month’s available amount while your base plan stays visible.",
    "sections": [
      [
        "When money remains",
        "Suppose you planned $120 for supplies and spent $95. Carrying the $25 balance into another $120 month gives you $145 available. The new base plan is still $120."
      ],
      [
        "When spending exceeds the plan",
        "If you spent $135 instead, the adjustment is negative $15. With the same base, you start with $105. Check for a Rollover Adjustment before entering a manual correction so the difference counts only once."
      ]
    ],
    "prompt": "Compare my base plan, rollover and starting amount in three columns. Show the calculation for each category.",
    "article": false
  },
  {
    "coach": "ai-life-coach",
    "slug": "ai-accountability-coach",
    "title": "AI Accountability Coach for Weekly Check-Ins",
    "summary": "Use a short check-in to review a promise, spot an obstacle and choose one next action.",
    "sections": [
      [
        "Decide what counts",
        "Replace ‘work on my project’ with ‘send a one-page outline by Thursday.’ Write down what you will be able to point to when it is done. Save the goal in My Goals."
      ],
      [
        "Return with a specific update",
        "If Thursday comes and you have three headings, report those and what got in the way. A useful next step might be to send the headings for feedback before writing the full outline."
      ]
    ],
    "prompt": "Ask me what I committed to, what happened and what I can finish tomorrow. Wait for each answer before moving on.",
    "article": false
  },
  {
    "coach": "ai-life-coach",
    "slug": "daily-habit-tracker",
    "title": "Daily Habit Tracker and Routine Planner",
    "summary": "Try a seven-day record that makes it easy to tell a missed habit from a missing note.",
    "sections": [
      [
        "Pick a cue you already notice",
        "Put a book beside your coffee mug. After pouring coffee, read one page. Keep a simple record with the day, whether you poured coffee and whether you read."
      ],
      [
        "Read the pattern",
        "If you read on four workdays, skipped Friday and made no coffee on the weekend, the cue was missing twice. Try a weekend cue such as clearing your breakfast plate and compare the next seven days."
      ]
    ],
    "prompt": "Make me a seven-row habit log. Include a place to mark ‘cue absent’ and ‘unknown’ separately from ‘skipped’.",
    "article": false
  },
  {
    "coach": "ai-life-coach",
    "slug": "weekly-goal-planner",
    "title": "Weekly Goal Planner for Competing Priorities",
    "summary": "Turn a crowded to-do list into a week with one clear finish line and space for interruptions.",
    "sections": [
      [
        "Separate deadlines from wishes",
        "Write the consequence of waiting beside each item. A form due Friday may take priority over organizing a closet. Check whether anyone else needs time to respond before you can finish."
      ],
      [
        "Work backward",
        "If a signature takes two days, send the form Tuesday, check Thursday and reserve Friday for submission. Keep a separate list of tasks that can move if the signature arrives late."
      ]
    ],
    "prompt": "I have three 20-minute windows. Help me schedule my deadlines and show which tasks depend on someone else.",
    "article": false
  },
  {
    "coach": "ai-career-coach",
    "slug": "ai-mock-interview",
    "title": "AI Mock Interview Practice by Job Role",
    "summary": "Rehearse one interview question at a time and get feedback tied to the job description.",
    "sections": [
      [
        "Choose one skill to test",
        "Highlight a duty in the posting, such as resolving conflicts between departments. Remove contact details and paste the duty into the chat. Ask for a question that requires a specific example."
      ],
      [
        "Give the interviewer a follow-up",
        "If you say ‘we agreed on a schedule,’ expect to explain what you did. Try ‘I interviewed both leads, mapped the conflicts and proposed alternating meeting times.’ Use only details that actually happened."
      ]
    ],
    "prompt": "Interview me about handling competing priorities. Ask one follow-up about my decision, then rate how clearly I explained my role.",
    "article": false
  },
  {
    "coach": "ai-career-coach",
    "slug": "ai-resume-coach",
    "title": "AI Résumé Coach for Stronger Bullet Points",
    "summary": "Edit a résumé bullet for a particular opening while keeping the facts in your own words.",
    "sections": [
      [
        "Find the action",
        "‘Responsible for scheduling’ leaves the reader guessing. Ask who relied on the schedule, what changed and what you did when plans fell through."
      ],
      [
        "Compare a revision",
        "An example is ‘Coordinated weekly shifts for 12 volunteers and arranged coverage for absences.’ If you cannot verify the number, leave it out. Check every claim before using the revision."
      ]
    ],
    "prompt": "Compare my bullet with this job duty. Give me a shorter draft and list any claims that need evidence. Do not add numbers.",
    "article": false
  },
  {
    "coach": "ai-career-coach",
    "slug": "career-goal-planner",
    "title": "Career Goal Planner for a Job Search",
    "summary": "Organize a job search around evidence you can gather and tasks you can finish this week.",
    "sections": [
      [
        "Compare two openings",
        "Copy the main responsibilities from two roles you would consider. Mark each shared duty and write one example from your own experience beside it. Leave a gap where you have no example."
      ],
      [
        "Choose a deliverable",
        "For a common presentation requirement, prepare a two-minute explanation of a project. Record a practice take and note the point where you lose the thread. Save the next revision as a career goal."
      ]
    ],
    "prompt": "Group these duties by skill. Help me choose one work sample to prepare by Friday and define what a finished draft includes.",
    "article": false
  },
  {
    "coach": "ai-fitness-coach",
    "slug": "build-a-workout-plan-with-ai",
    "title": "How to Build a Workout Plan With AI",
    "summary": "A useful first draft starts with last week’s calendar. Find two openings you actually had and build around them.",
    "sections": [
      [
        "Write a brief before asking for exercises",
        "Take a week when life was busy. Say you had Tuesday evening at the gym and Saturday morning at home. Give the coach the travel time, equipment and actual minutes available in each place. Mention your experience and any movements you need to avoid. Ask it to repeat those constraints before writing the plan."
      ],
      [
        "Test the plan against a bad day",
        "Imagine Tuesday’s meeting runs over by 15 minutes. Which part of the plan still fits? Ask for a shorter version that keeps preparation and breaks. Save the two versions with names you can recognize in My Workouts. After the first week, compare the estimated and actual duration. If setup ate six minutes, include that detail in the next draft."
      ]
    ],
    "prompt": "I finished the Tuesday session in 38 minutes instead of 30. Setup took six minutes and I waited for a machine. Revise Tuesday using equipment in one area and leave Saturday alone.",
    "article": true
  },
  {
    "coach": "ai-budgeting-coach",
    "slug": "budget-without-linking-a-bank",
    "title": "How to Make a Budget Without Linking Your Bank",
    "summary": "Build a budget from totals you enter yourself. A small sample month shows how to catch a missing expense before copying the plan forward.",
    "sections": [
      [
        "Create a starting month",
        "Use a statement privately to count recurring bills and collect receipts for flexible spending. Enter category totals in My Budget. For a sample $3,000 month with $1,800 in fixed costs, $650 for everyday purchases and $400 for other planned expenses, the difference is $150. Label that amount separately while checking for missing bills."
      ],
      [
        "Follow one transaction from receipt to review",
        "Suppose a $42 grocery receipt brings your grocery total from $310 to $352. Check that the category changed by $42. If you later review a card statement, the same purchase may appear under a different date. Match the amount and store before adding it again. At month-end, separate one-time costs from recurring ones before deciding which figures to reuse."
      ]
    ],
    "prompt": "Here are my category totals with identifying details removed. Reconcile them against my monthly total, show any gap and ask about irregular expenses I might have overlooked.",
    "article": true
  },
  {
    "coach": "ai-career-coach",
    "slug": "practice-job-interview-with-ai",
    "title": "How to Practice for a Job Interview With AI",
    "summary": "Practice the same question twice. Change one part of your answer between attempts so you can tell whether the revision helped.",
    "sections": [
      [
        "Build a short story from real events",
        "Try the question ‘Tell me about a plan that fell apart.’ Sketch the situation, your responsibility, the action you took and the result. For example, a venue canceled before a workshop. You had to keep the date, found two smaller rooms and split the group into rotating sessions. The workshop ran on schedule. Replace every detail with your own experience."
      ],
      [
        "Listen for missing decisions",
        "Say your first answer out loud. If most of it describes the canceled venue, shorten that setup to one sentence. Spend the extra time explaining why you chose two rooms and how you told attendees where to go. Ask the coach which question a hiring manager would still have. Record a second take and compare the two endings."
      ]
    ],
    "prompt": "Ask me about a setback. After my answer, quote the sentence that explains my decision. If there is none, ask a follow-up. Let me try again before giving more feedback.",
    "article": true
  },
  {
    "coach": "ai-life-coach",
    "slug": "ai-accountability-partner",
    "title": "How to Use AI as an Accountability Partner",
    "summary": "A check-in works best when you can pick up where you left off. Keep a short record you can bring back even after a missed week.",
    "sections": [
      [
        "Write a commitment you can verify",
        "For a goal like organizing the garage, take one shelf as the first milestone. Define done as ‘everything on the shelf has a home or is in the donation box.’ Put a review on your calendar for Sunday. When you open the coach, bring the exact wording and a sentence about the current state."
      ],
      [
        "Use a missed check-in as information",
        "Suppose the shelf is half clear because you spent Saturday deciding what to donate. Ask the coach to separate sorting from disposal. Your next commitment might be to label three boxes and finish sorting the shelf. Keep the original goal and the latest decision together in My Goals so you can see how the plan changed."
      ]
    ],
    "prompt": "Here is my previous commitment and my actual progress. Identify the decision that slowed me down. Ask one question, then help me write a smaller commitment with a review date.",
    "article": true
  },
  {
    "coach": "ai-life-coach",
    "slug": "ai-vs-human-coaching",
    "title": "AI Coaching vs. Human Coaching",
    "summary": "Compare the kind of feedback you need, the time you have and the cost of a realistic month before choosing a coach.",
    "sections": [
      [
        "Try the same task two ways",
        "Consider preparing for a presentation. An AI coach can help rearrange your outline and generate skeptical audience questions on demand. A person watching the rehearsal can notice when you rush a key point or lose the room. If your biggest concern is delivery, arrange a live rehearsal. If it is structure, begin with a written draft."
      ],
      [
        "Compare what the price includes",
        "Estimate how often you will ask for feedback. Check the message allowance and renewal terms of an AI plan. For a human coach, ask how long sessions last and whether follow-up is included. A combination can work well. Draft questions on your own, rehearse with a colleague and use a live coaching session for the hardest decision."
      ]
    ],
    "prompt": "I am preparing a five-minute presentation. Review the order of my main points, then give me three questions to ask someone who watches me rehearse.",
    "article": true
  },
  {
    "coach": "ai-life-coach",
    "slug": "new-years-resolutions",
    "title": "How to Stick to New Year’s Resolutions With AI",
    "summary": "Plan for the first week that goes wrong. A January reading goal shows how to restart without turning missed days into a backlog.",
    "sections": [
      [
        "Give the resolution a fallback",
        "‘Read more this year’ could mean ten minutes after dinner on Monday, Wednesday and Friday. Decide in advance what counts on a late night. For example, read one paragraph and mark it as a short session. Keep the full and short versions separate so you can see what fit your schedule."
      ],
      [
        "Set a review before February",
        "After two weeks, look at the six planned sessions. If you completed three, shortened two and missed one, ask what those three difficult evenings had in common. A recurring Wednesday obligation might mean moving just that session to Saturday. Try the revised calendar for another two weeks before changing the goal again."
      ]
    ],
    "prompt": "Here are six planned reading sessions and what happened. Find one repeated obstacle. Suggest a single change for the next two weeks and a date to review it.",
    "article": true
  }
];
