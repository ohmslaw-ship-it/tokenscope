import type { ReactNode } from "react";

type ContainerProps = {
  className?: string;
  children: ReactNode;
};

export function Container({ className, children }: ContainerProps) {
  return (
    <div
      className={"mx-auto w-full max-w-[1296px] px-6 md:px-12 ts-container " + (className ?? "")}
    >
      {children}
    </div>
  );
}