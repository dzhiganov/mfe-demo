import type { ButtonHTMLAttributes } from "react";
import "./Button.css";

export function Button({
    className,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
    const classes = className ? `uikit-button ${className}` : "uikit-button";
    return <button className={classes} {...props} />;
}
