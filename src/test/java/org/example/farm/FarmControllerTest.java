package org.example.farm;

import jakarta.persistence.EntityManager;
import org.example.farm.crop.*;
import org.example.items.Item;
import org.example.items.ItemRepository;
import org.example.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:farm-read-api",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.show-sql=false"})
@Transactional
class FarmControllerTest {
    @Autowired
    private JwtService jwt;
    @Autowired
    private UserDetailsService users;
    @Autowired
    private ItemRepository items;
    @Autowired
    private FarmCropRepository crops;
    @Autowired
    private FarmCropSeedRepository seeds;
    @Autowired
    private FarmCropExtraDropRepository drops;
    @Autowired
    private EntityManager entityManager;
    private MockMvc mvc;

    @BeforeEach
    void setUp(@Autowired WebApplicationContext context, @Autowired FilterChainProxy security) {
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    @Test
    void requiresApplicationLogin() throws Exception {
        mvc.perform(get("/farm/crops")).andExpect(status().isUnauthorized());
    }

    @Test
    void returnsEmptyArrayForAdmin() throws Exception {
        mvc.perform(get("/farm/crops").header("Authorization", bearer("admin")))
                .andExpect(status().isOk()).andExpect(content().json("[]", JsonCompareMode.STRICT));
    }

    @Test
    void playerReadsSortedPublicFieldsWithoutGameLogin() throws Exception {
        crops.save(new FarmCrop(item(10, "Potato")));
        var crop = crops.save(new FarmCrop(item(20, "Cotton")));
        seeds.save(new FarmCropSeed(item(30, "Alpha mega"), crop, null, 10, false));
        seeds.save(new FarmCropSeed(item(31, "Zeta"), crop, null));
        var seed = seeds.save(new FarmCropSeed(item(32, "Basic"), crop, "Cotton"));
        drops.save(new FarmCropExtraDrop(item(42, "Fiber"), seed));
        drops.save(new FarmCropExtraDrop(item(41, "Fluff"), seed));
        entityManager.flush();
        entityManager.clear();

        mvc.perform(get("/farm/crops").header("Authorization", bearer("player")))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        [
                          {"cropItemId":20,"name":"Cotton","imageUrl":"/api/items/20/icon","seeds":[
                            {"seedItemId":32,"name":"Basic","imageUrl":"/api/items/32/icon",
                             "cropMultiplier":1,"purchasableSeed":true,"extraDrops":[
                               {"itemId":41,"name":"Fluff","imageUrl":"/api/items/41/icon"},
                               {"itemId":42,"name":"Fiber","imageUrl":"/api/items/42/icon"}
                             ]},
                            {"seedItemId":31,"name":"Zeta","imageUrl":"/api/items/31/icon",
                             "cropMultiplier":1,"purchasableSeed":true,"extraDrops":[]},
                            {"seedItemId":30,"name":"Alpha mega","imageUrl":"/api/items/30/icon",
                             "cropMultiplier":10,"purchasableSeed":false,"extraDrops":[]}
                          ]},
                          {"cropItemId":10,"name":"Potato","imageUrl":"/api/items/10/icon","seeds":[]}
                        ]
                        """, JsonCompareMode.STRICT));
    }

    private Item item(long id, String name) {
        return items.save(new Item(id, name));
    }

    private String bearer(String username) {
        return "Bearer " + jwt.createToken(users.loadUserByUsername(username));
    }
}
