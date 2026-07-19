import type { NextFunction, Request, Response } from "express";


export const defaultLanguage = (req: Request, Res: Response, next: NextFunction) => {

    console.log("i am here");

    next()
}