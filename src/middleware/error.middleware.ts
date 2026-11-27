import { NextFunction, Request, Response } from "express";

class AppError extends Error{
    public statusCode:number;
    constructor(statusCode:number,message:string){
        super(message)
        this.statusCode=statusCode
        
    }

};

const globalErrorHandler= async(err:any,req:Request,res:Response,next:NextFunction)=>{
let statusCode=500
let message=`Something went wrong ${err.message}`;

if(err instanceof AppError){
    statusCode=err.statusCode
    message=err.message
}

res.status(statusCode).json({
    success:false,
    message:message,
    err,

})
}

export default globalErrorHandler;