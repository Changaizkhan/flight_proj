# SendGrid setup (status email to client)

Jab admin **status change** kare, client ko email jati hai with:
- **Passenger name**
- **Current status**
- **Tracking ID** (website par track karne ke liye)

---

## 1. `.env` mein real values (abhi placeholder hai to email nahi jayegi)

```env
SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=your-verified@email.com
SENDGRID_FROM_NAME=FLYAWAYS
```

- API key: SendGrid → Settings → API Keys  
- `SENDGRID_FROM_EMAIL`: **Single Sender Verification** wali email (exact same)

## 2. Ticket par client email

Add ticket form mein **EMAIL** field bharna zaroori hai.

## 3. Test

1. `npm run dev` restart  
2. Ticket create karo (apni email client field mein)  
3. Status change karo (Booked → Confirmed)  
4. Dashboard message: `Email sent to ...`

---

## Email template (client ko kya dikhega)

- Hello + **passenger name**
- Bara box: **Current status** (Confirmed, Booked, …)
- Highlight: **Tracking ID** (`TRK-XXXXXX`)
- Booking reference + route

Subject: `FLYAWAYS — TRK-ABC123 — Status: Confirmed`
