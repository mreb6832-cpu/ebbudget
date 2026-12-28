
# EBBUDGET

Manage Your Money. Grow Your Future.

EBBUDGET is a personal and business finance management platform.

## Features

- User registration and login
- Personal Wallet
- Business Wallet
- Income tracking
- Expense tracking
- Budget planning
- Product management
- Supplier management
- Sales tracking
- Profit calculations
- Financial reports
- CSV report export
- PWA installation support
- Responsive design

## Technologies

- HTML5
- CSS3
- JavaScript
- Supabase Authentication
- LocalStorage
- Progressive Web App (PWA)
- GitHub
- Vercel

## Project Structure

```text
EBBUDGET/
├── index.html
├── login.html
├── register.html
├── dashboard.html
├── profile.html
├── sw.js
├── pages/
├── css/
├── js/
├── config/
├── pwa/
└── assets/
    └── icons/
```

## Installation

1. Download or clone the repository.
2. Open the project using a local development server.
3. Configure Supabase in config/supabase.js.
4. Deploy the project using Vercel.

## Supabase Configuration

Add your Supabase Project URL and Publishable Key in:

config/supabase.js

Never expose your Supabase service_role key.

## Important Note

Income, expenses, sales, products and budgets currently use browser LocalStorage.

They are not yet synchronized between devices or securely stored in Supabase.

Supabase database tables and Row Level Security (RLS) must be configured before production use.

## Deployment

Recommended hosting: Vercel.

## Project Name

EBBUDGET

Manage Your Money. Grow Your Future.
