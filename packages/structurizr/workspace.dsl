workspace "MKK - Target architecture" "Target architecture for the MKK website and its integrations." {
    model {
        visitor = person "Visitor" "Browses the website and books activities."
        editor = person "Content editor" "Maintains website content."
        eventAdmin = person "Event administrator" "Manages events and bookings."
        developer = person "Developer / IT" "Maintains MKK-owned applications."
        gymHost = person "Gym host" "Manages opening hours."
        volunteer = person "Volunteer" "Receives club communications."

        website = softwareSystem "MKK website" "MKK-owned public website and content editing application." {
            frontend = container "Website" "Public website with static content and runtime integrations." "Astro" {
                tags "Web Application"
            }
            studio = container "Sanity Studio" "MKK-maintained content editor, schemas and customisations." "Sanity Studio" {
                tags "Web Application"
            }
            rss = container "RSS feed" "Publishes upcoming events to MailerLite." "Astro endpoint"
        }

        contentLake = softwareSystem "Sanity Content Lake" "Sanity-managed content storage and API." {
            tags "External System"
        }
        fienta = softwareSystem "Fienta" "Event management, bookings and payments." {
            tags "External System"
        }
        calendar = softwareSystem "Google Calendar" "Opening hours and facility bookings." {
            tags "External System"
        }
        mailerlite = softwareSystem "MailerLite" "Email campaigns and internal communication." {
            tags "External System"
        }
        membership = softwareSystem "Membership management" "Member registration, pricing and club administration." {
            tags "External System"
        }
        netlify = softwareSystem "Netlify" "Managed hosting, builds, deploy hooks and forms." {
            tags "External System"
        }

        visitor -> website "Browses club information"
        editor -> website "Edits content"
        developer -> website "Develops and maintains"
        volunteer -> website "Receives contact submissions"
        eventAdmin -> fienta "Manages events"
        eventAdmin -> calendar "Updates bookings"
        gymHost -> calendar "Manages opening hours"
        visitor -> fienta "Books events"
        visitor -> membership "Registers as member"
        fienta -> visitor "Booking confirmations" "Email"
        fienta -> eventAdmin "Booking notifications" "Email"
        mailerlite -> visitor "Course announcements" "Email"
        mailerlite -> volunteer "Internal updates" "Email"

        website -> contentLake "Reads and writes content" "API"
        website -> fienta "Fetches events" "API"
        website -> calendar "Fetches schedules" "API"
        website -> membership "Registration and statistics" "HTTPS / API"
        website -> mailerlite "Provides event feed" "RSS"
        website -> netlify "Hosted and deployed via" "HTTPS / deploy hook"

        visitor -> frontend "Browses" "HTTPS"
        editor -> studio "Edits and publishes" "HTTPS"
        developer -> frontend "Maintains code and design"
        developer -> studio "Maintains schemas and deployment"
        developer -> netlify "Configures builds and deployment"
        studio -> contentLake "Reads and writes content" "API"
        studio -> netlify "Triggers website rebuild" "Deploy hook"
        netlify -> contentLake "Fetches site content (build time)" "API"
        netlify -> membership "Fetches statistics (build time, optional)" "API"
        netlify -> frontend "Builds and hosts" "HTTPS"
        frontend -> fienta "Fetches events (runtime)" "API"
        frontend -> calendar "Fetches schedules (runtime)" "API"
        frontend -> membership "Embeds or redirects to registration" "HTTPS"
        frontend -> netlify "Submits contact forms" "Netlify Forms"
        netlify -> volunteer "Contact form submissions" "Email"
        frontend -> rss "Provides event data"
        rss -> mailerlite "Upcoming events" "RSS"
    }

    views {
        systemContext website "SystemContext" {
            include *
            autoLayout lr
            title "MKK - Target system context"
        }
        container website "Containers" {
            include *
            autoLayout lr
            title "MKK - Target container architecture"
        }
        styles {
            element "Person" {
                shape Person
                background #08427b
                color #ffffff
            }
            element "Software System" {
                background #1168bd
                color #ffffff
            }
            element "Container" {
                background #438dd5
                color #ffffff
            }
            element "External System" {
                background #999999
                color #ffffff
            }
            element "Web Application" {
                shape WebBrowser
            }
        }
    }
}
