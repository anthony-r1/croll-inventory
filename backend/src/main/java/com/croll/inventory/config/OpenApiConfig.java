package com.croll.inventory.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Inventarios Croll - REST API")
                        .version("1.0.0")
                        .description("API RESTful de alto rendimiento para control de inventarios, lector de escáner de códigos de barras, pesaje dinámico, alertas automáticas y reportes.")
                        .contact(new Contact()
                                .name("Croll Industrial Systems")
                                .email("soporte@croll.com")
                                .url("https://croll.vercel.app"))
                        .license(new License().name("Proprietary - Croll Inc.")));
    }
}
