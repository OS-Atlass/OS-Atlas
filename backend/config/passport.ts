import passport from "passport";
import { Strategy as GithubStrategy } from "passport-github2";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

passport.use(
  new GithubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      callbackURL: `${process.env.BACKEND_URL || "http://localhost:4000"}/api/auth/github/callback`,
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
              user.githubId = profile.id;
              user.provider = user.googleId ? "google" : "github";
              user.avatar = profile.photos?.[0]?.value || user.avatar;
              user.username = profile.username || user.username;
              await user.save();
              return done(null, user);
            }
          }

          user = await User.create({
            githubId: profile.id,
            username: profile.username,
            avatar: profile.photos?.[0]?.value || "",
            email: profile.emails?.[0]?.value || "",
            provider: "github",
          });
        } else {
          user.username = profile.username;
          user.avatar = profile.photos?.[0]?.value || user.avatar;
          if (profile.emails?.[0]?.value && !user.email) {
            user.email = profile.emails[0].value;
          }
          await user.save();
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: `${process.env.BACKEND_URL || "http://localhost:4000"}/api/auth/google/callback`,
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
              user.googleId = profile.id;
              user.provider = user.githubId ? "github" : "google";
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
      } catch (err) {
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
