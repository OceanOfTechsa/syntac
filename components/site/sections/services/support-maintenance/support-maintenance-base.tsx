import SectionDivider from "@/components/site/section-devider";
import Cta from "@/components/site/sections/services/shared/cta";
import HeroSection from "@/components/site/sections/services/shared/hero-section";

const SupportMaintenanceBase = () => {
    return (
        <div className={"flex flex-col w-full p-0 "}>
            <SectionDivider>
                <HeroSection
                    data-divider
                    service="Support & Maintenance"
                    serviceText="Reliable support for your software"
                    useFlipWords={true}
                    flipWords={[
                        "Reliable",
                        "Secure",
                        "Performant",
                        "Up to Date",
                        "Future-Ready",
                    ]}
                    children={<Cta />}
                    title="Keep your digital solutions"
                    paragraph="We help your websites, web applications, and business systems remain reliable long after launch. From bug fixes and security updates to performance optimisation and ongoing improvements, we provide the technical support your software needs to keep running smoothly as your business grows."
                />
            </SectionDivider>
        </div>
    )
}
export default SupportMaintenanceBase;
