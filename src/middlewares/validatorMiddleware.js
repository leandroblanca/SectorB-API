import {validationResult} from "express-validator"

const validationMiddleware = (req, res, next) => {
    const errors = validationResult(req)

    if(!errors.isEmpty()) {
        const error = errors.array()[0]
        const message = error.msg === "Invalid value" ? "Revisá los datos ingresados." : error.msg
        return res.status(400).json({
            success: false,
            message
        })
    }
    next()
}

export default validationMiddleware;