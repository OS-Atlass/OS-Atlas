import express from 'express';
import { verifyToken } from '../middleware/authMiddleware';
import User from "../models/User"

const router = express.Router();

router.get('/profile', verifyToken, async (req, res)=>{
    try {
        const user = await User.findById(req.user.id);
        if(!user) return res.status(404).json({message : "User Not Found"});
        res.json(user)
    }
    catch(error){
        res.send(500).json({message : "Error Fetching profile"})
    }
})

export default router;