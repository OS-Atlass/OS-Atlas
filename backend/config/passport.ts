import passport from "passport";
import { Strategy as GithubStrategy } from "passport-github2";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

// Validate GitHub OAuth configuration
if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
  console.warn("⚠️  WARNING: GitHub OAuth credentials not set. GitHub login will not work.");
  console.warn("   Please set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in your .env file");
}

const GITHUB_CALLBACK_URL = `${process.env.BACKEND_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/auth/github/callback`;
console.log(`🔗 GitHub OAuth Callback URL: ${GITHUB_CALLBACK_URL}`);
console.log(`   Make sure this URL is registered in your GitHub OAuth app settings!`);

passport.use(
  new GithubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      callbackURL: GITHUB_CALLBACK_URL,
    },
    async (
      accessToken: string,
      refreshToken: string,
      profile: any,
      done: (error: any, user?: any) => void
    ) => {
      try {
        let user = await User.findOne({ githubId: profile.id });
        if (!user) {
          if (profile.emails?.[0]?.value) {
            user = await User.findOne({ email: profile.emails[0].value });
            if (user) {
              // Link GitHub account to existing user
              user.githubId = profile.id;
              user.githubAccessToken = accessToken; // Store GitHub access token
              // If user already has googleId, keep provider as is, otherwise set to github
              if (!user.provider || user.provider === "local") {
                user.provider = "github";
              }
              user.avatar = profile.photos?.[0]?.value || user.avatar;
              user.username = profile.username || user.username;
              await user.save();
              return done(null, user);
            }
          }

          user = await User.create({
            githubId: profile.id,
            githubAccessToken: accessToken, // Store GitHub access token
            username: profile.username,
            avatar: profile.photos?.[0]?.value || "",
            email: profile.emails?.[0]?.value || "",
            provider: "github",
          });
        } else {
          user.username = profile.username;
          user.githubAccessToken = accessToken; // Update access token on each login
          user.avatar = profile.photos?.[0]?.value || user.avatar;
          if (profile.emails?.[0]?.value && !user.email) {
            user.email = profile.emails[0].value;
          }
          await user.save();
        }
        return done(null, user);
      } catch (err: any) {
        console.error("GitHub OAuth error:", err?.message || err);
        return done(err);
      }
    }
  )
);

// Validate Google OAuth configuration
if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  console.warn("⚠️  WARNING: Google OAuth credentials not set. Google login will not work.");
  console.warn("   Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your .env file");
}

const GOOGLE_CALLBACK_URL = `${process.env.BACKEND_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/auth/google/callback`;
console.log(`🔗 Google OAuth Callback URL: ${GOOGLE_CALLBACK_URL}`);
console.log(`   Make sure this URL is registered in your Google OAuth app settings!`);

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: GOOGLE_CALLBACK_URL,
    },
    async (
      accessToken: string,
      refreshToken: string,
      profile: any,
      done: (error: any, user?: any) => void
    ) => {
      try {
        let user = await User.findOne({ googleId: profile.id });
        if (!user) {
          if (profile.emails?.[0]?.value) {
            user = await User.findOne({ email: profile.emails[0].value });
            if (user) {
              // Link Google account to existing user
              user.googleId = profile.id;
              // If user already has githubId, keep provider as is, otherwise set to google
              if (!user.provider || user.provider === "local") {
                user.provider = "google";
              }
              user.avatar = profile.photos?.[0]?.value || user.avatar;
              await user.save();
              return done(null, user);
            }
          }

          const email = profile.emails?.[0]?.value || "";
          const username = profile.displayName || (email ? email.split("@")[0] : "user");
          user = await User.create({
            googleId: profile.id,
            username: username,
            avatar: profile.photos?.[0]?.value || "",
            email: email,
            provider: "google",
          });
        } else {
          user.username = profile.displayName || user.username;
          user.avatar = profile.photos?.[0]?.value || user.avatar;
          if (profile.emails?.[0]?.value && !user.email) {
            user.email = profile.emails[0].value;
          }
          await user.save();
        }
        return done(null, user);
      } catch (err: any) {
        console.error("Google OAuth error:", err?.message || err);
        return done(err);
      }
    }
  )
);

passport.serializeUser((user: any, done: (err: any, id?: any) => void) => {
  done(null, user);
});

passport.deserializeUser(async (id: string, done: (err: any, user?: any) => void) => {
  const user = await User.findById(id);
  done(null, user);
});

export default passport;
