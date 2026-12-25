import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;

const minDuration = 30;
const maxDuration = 180;
const feeRate = 0.1;

function containValue(value, name){
    if (value === undefined || value === null){
        return `${name} is required.`;
    }
    return null;
}

function validNumber(value, name){
    if (typeof value !== 'number' || !Number.isFinite(value)){
        return `${name} must be a number.`;
    }
    return null
}

app.post("/calculate-cost", async (req, res) => {
    try {
        const {agreedRate, durationMinutes} = req.body ?? {};

        const missingValue = containValue(agreedRate, "agreedRate")
            ?? containValue(durationMinutes, "durationMinutes");
        
        const invalidValue = validNumber(agreedRate, "agreedRate")
            ?? validNumber(durationMinutes, "durationMinutes");

        if (missingValue){
            return res.status(400).json({error : missingValue});
        }

        if (invalidValue){
            return res.status(400).json({error : invalidValue});
        }

        if (agreedRate <= 0){
            return res.status(400).json({ error : 'agreedRate must be greater than 0.'});
        }

        if (durationMinutes < minDuration || durationMinutes > maxDuration){
            return res.status(400).json({error : `durationMinutes must be between ${minDuration} and ${maxDuration}.`});
        }
        const subtotal = agreedRate*(durationMinutes/60);
        const platformFee = feeRate*subtotal;
        const total = subtotal + platformFee; 

        const result = {
            subtotal : Math.round(subtotal*100)/100,
            platformFee : Math.round(platformFee*100)/100,
            total : Math.round(total*100)/100,
        }

        res.status(200).json(result);
    } catch (error) {
        return res.status(500).json({error : "Something went wrong."});
    }
})

app.listen(PORT, () => console.log(`Cost calculator listening on port ${PORT}`));