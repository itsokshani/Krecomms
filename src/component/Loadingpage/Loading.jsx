import React, { useEffect, useState } from "react";
import "./Loading.css";

const LoadingPage = ({ onEnter }) => {
    const [progress, setProgress] = useState(0);
    const [finished, setFinished] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 100) {
                    clearInterval(interval);

                    setTimeout(() => {
                        setFinished(true);
                    }, 700);

                    return 100;
                }

                return prev + 1;
            });
        }, 35);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="loading-page">

            {/* LOGO */}
            <h1 className="loading-logo">
                Krecomms
            </h1>


            {!finished ? (
                <>
                    {/* LOADING ANIMATION */}
                    <div className="loading-animation">

                        {/* FIXED DOTS */}
                        <div className="dots">

                            {[0, 1, 2, 3, 4].map((index) => {

                                const consumed =
                                    progress >= (index + 1) * 20;

                                return (
                                    <span
                                        key={index}
                                        className={
                                            consumed ? "consumed" : ""
                                        }
                                        style={{
                                            left: `${10 + index * 20}%`
                                        }}
                                    ></span>
                                );
                            })}

                        </div>


                        {/* BUTTERFLY */}
                        <div
                            className="butterfly"
                            style={{
                                left: `${10 + (progress / 100) * 80}%`
                            }}
                        >
                            🦋
                        </div>

                    </div>


                    {/* LOADING TEXT */}
                    <p className="loading-text">
                        loading your movies...
                    </p>


                    {/* PERCENTAGE */}
                    <div className="percentage">
                        {progress}%
                    </div>
                </>

            ) : (

                /* FINISHED SCREEN */
                <div className="enter-section">

                    <div className="big-butterfly">
                        🦋
                    </div>

                    <button
                        className="enter-button"
                        onClick={onEnter}
                    >
                        ENTER Krecomms
                    </button>

                </div>

            )}

        </div>
    );
};

export default LoadingPage;