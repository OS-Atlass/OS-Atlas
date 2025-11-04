import passport from "passport";
import { Strategy as GithubStrategy } from "passport-github2";
import User from "../models/User"

passport.use (
    new GithubStrategy(
        {
         clientID: process.env.GITHUB_CLIENT_ID,
         clientSecret: process.env.GITHUB_CLIENT_SECRET,
         callbackURL: "http://localhost:4000/auth/github/callback",
        },
        async(accessToken, refreshToken, Profiler, done) => {
            try {
                let user = await User.findOne({ githubId : proile.id})
                if(!user){
                    user = await User.create({
                        githubId: profile.id,
                        username : profile.username,
                        avatar : profile.photos[0].value,
                        email : profile.email?.[0]?.value || "",
                    });
                }
                return done(null, user)
            } catch (err) {
                return done(err)
            }
        }
    )
);

passport.serializeUser((user, done) => {
    done(null, user)
});
passport.deserializeUser(async (id, done)=> {
    const user = await User.findById(id);
    done(null, user)
});

export default passport