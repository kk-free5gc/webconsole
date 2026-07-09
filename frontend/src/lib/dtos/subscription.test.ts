import { test, describe } from "vitest";
import { Subscription } from "../../api";
import {
  FlowsMapperImpl,
  SubscriptionMapperImpl,
  SubscriptionDTO,
  defaultSubscriptionDTO,
} from "./subscription";
import assert from "node:assert";

const defaultSubscription = (): Subscription => ({
  userNumber: 1,
  plmnID: "20893",
  ueId: "imsi-208930000000001",
  AuthenticationSubscription: {
    authenticationMethod: "5G_AKA",
    sequenceNumber: "000000000023",
    authenticationManagementField: "8000",
    permanentKey: {
      permanentKeyValue: "8baf473f2f8fd09487cccbd7097c6862",
      encryptionKey: 0,
      encryptionAlgorithm: 0,
    },
    milenage: {
      op: {
        opValue: "",
        encryptionKey: 0,
        encryptionAlgorithm: 0,
      },
    },
    opc: {
      opcValue: "8e27b6af0e692e750f32667a3b14605d",
      encryptionKey: 0,
      encryptionAlgorithm: 0,
    },
  },
  AccessAndMobilitySubscriptionData: {
    gpsis: ["msisdn-"],
    subscribedUeAmbr: {
      uplink: "1 Gbps",
      downlink: "2 Gbps",
    },
    nssai: {
      defaultSingleNssais: [
        {
          sst: 1,
          sd: "010203",
        },
      ],
      singleNssais: [
        {
          sst: 1,
          sd: "112233",
        },
      ],
    },
  },
  SessionManagementSubscriptionData: [
    {
      singleNssai: {
        sst: 1,
        sd: "010203",
      },
      dnnConfigurations: {
        internet: {
          pduSessionTypes: {
            defaultSessionType: "IPV4V6",
            allowedSessionTypes: ["IPV4", "IPV6", "IPV4V6"],
          },
          sscModes: {
            defaultSscMode: "SSC_MODE_1",
            allowedSscModes: ["SSC_MODE_2", "SSC_MODE_3"],
          },
          "5gQosProfile": {
            "5qi": 9,
            arp: {
              priorityLevel: 8,
              preemptCap: "",
              preemptVuln: "",
            },
            priorityLevel: 8,
          },
          sessionAmbr: {
            uplink: "1000 Mbps",
            downlink: "1000 Mbps",
          },
          staticIpAddress: [],
        },
      },
    },
    {
      singleNssai: {
        sst: 1,
        sd: "112233",
      },
      dnnConfigurations: {
        internet: {
          pduSessionTypes: {
            defaultSessionType: "IPV4V6",
            allowedSessionTypes: ["IPV4", "IPV6", "IPV4V6"],
          },
          sscModes: {
            defaultSscMode: "SSC_MODE_1",
            allowedSscModes: ["SSC_MODE_2", "SSC_MODE_3"],
          },
          "5gQosProfile": {
            "5qi": 8,
            arp: {
              priorityLevel: 8,
              preemptCap: "",
              preemptVuln: "",
            },
            priorityLevel: 8,
          },
          sessionAmbr: {
            uplink: "1000 Mbps",
            downlink: "1000 Mbps",
          },
          staticIpAddress: [],
        },
      },
    },
  ],
  SmfSelectionSubscriptionData: {
    subscribedSnssaiInfos: {
      "01010203": {
        dnnInfos: [
          {
            dnn: "internet",
          },
        ],
      },
      "01112233": {
        dnnInfos: [
          {
            dnn: "internet",
          },
        ],
      },
    },
  },
  AmPolicyData: {
    subscCats: ["free5gc"],
  },
  SmPolicyData: {
    smPolicySnssaiData: {
      "01010203": {
        snssai: {
          sst: 1,
          sd: "010203",
        },
        smPolicyDnnData: {
          internet: {
            dnn: "internet",
          },
        },
      },
      "01112233": {
        snssai: {
          sst: 1,
          sd: "112233",
        },
        smPolicyDnnData: {
          internet: {
            dnn: "internet",
          },
        },
      },
    },
  },
  FlowRules: [
    {
      filter: "1.1.1.1/32",
      precedence: 128,
      snssai: "01010203",
      dnn: "internet",
      qosRef: 1,
    },
    {
      filter: "1.1.1.1/32",
      precedence: 127,
      snssai: "01112233",
      dnn: "internet",
      qosRef: 2,
    },
  ],
  QosFlows: [
    {
      snssai: "01010203",
      dnn: "internet",
      qosRef: 1,
      "5qi": 8,
      mbrUL: "208 Mbps",
      mbrDL: "208 Mbps",
      gbrUL: "108 Mbps",
      gbrDL: "108 Mbps",
    },
    {
      snssai: "01112233",
      dnn: "internet",
      qosRef: 2,
      "5qi": 7,
      mbrUL: "407 Mbps",
      mbrDL: "407 Mbps",
      gbrUL: "207 Mbps",
      gbrDL: "207 Mbps",
    },
  ],
  ChargingDatas: [
    {
      snssai: "01010203",
      dnn: "",
      filter: "",
      chargingMethod: "Offline",
      quota: "100000",
      unitCost: "1",
    },
    {
      snssai: "01010203",
      dnn: "internet",
      qosRef: 1,
      filter: "1.1.1.1/32",
      chargingMethod: "Offline",
      quota: "100000",
      unitCost: "1",
    },
    {
      snssai: "01112233",
      dnn: "",
      filter: "",
      chargingMethod: "Online",
      quota: "100000",
      unitCost: "1",
    },
    {
      snssai: "01112233",
      dnn: "internet",
      qosRef: 2,
      filter: "1.1.1.1/32",
      chargingMethod: "Online",
      quota: "5000",
      unitCost: "1",
    },
  ],
});

describe("SubscriptionDTO", ({ extend }) => {
  describe("default subscription", () => {
    test("build", ({ expect }) => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromDto(defaultSubscriptionDTO());
      assert.deepEqual(JSON.parse(JSON.stringify(subscription)), defaultSubscription());
    });

    test("parse", ({ expect }) => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromSubscription(defaultSubscription());
      assert.deepEqual(JSON.parse(JSON.stringify(subscription)), defaultSubscriptionDTO());
    });
  });

  describe("subscription with up security", () => {
    const subscriptionWithUpSecurity: Subscription = defaultSubscription();
    subscriptionWithUpSecurity.SessionManagementSubscriptionData[0].dnnConfigurations![
      "internet"
    ].upSecurity = {
      upIntegr: "1 Gbps",
      upConfid: "2 Gbps",
    };

    const subscriptionWithUpSecurityDTO: SubscriptionDTO = defaultSubscriptionDTO();
    subscriptionWithUpSecurityDTO.SnssaiConfigurations[0].dnnConfigurations[0].upSecurity = {
      upIntegr: "1 Gbps",
      upConfid: "2 Gbps",
    };

    test("build", ({ expect }) => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromDto(subscriptionWithUpSecurityDTO);
      expect(subscription).toEqual(subscriptionWithUpSecurity);
    });

    test("parse", () => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromSubscription(subscriptionWithUpSecurity);
      assert.deepEqual(
        JSON.parse(JSON.stringify(subscription)),
        JSON.parse(JSON.stringify(subscriptionWithUpSecurityDTO)),
      );
    });
  });

  // WNC: DNNs containing dots or underscores must survive the map<->array conversion
  // without collapsing (e.g. "fast.t-mobile.com" -> "fast") or losing characters.
  describe("DNN names with dots and underscores (WNC)", () => {
    test("round-trips dotted/underscore DNNs without mangling", () => {
      const dto = defaultSubscriptionDTO();
      dto.SnssaiConfigurations[0].dnnConfigurations[0].dnn = "fast.t-mobile.com";
      dto.SnssaiConfigurations[1].dnnConfigurations[0].dnn = "v2x_ip";

      const mapper = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const api = mapper.mapFromDto(dto);

      // API record keys must be the real DNNs (no "fast" phantom, no lost "_").
      assert.deepEqual(Object.keys(api.SessionManagementSubscriptionData[0].dnnConfigurations!), [
        "fast.t-mobile.com",
      ]);
      assert.deepEqual(Object.keys(api.SessionManagementSubscriptionData[1].dnnConfigurations!), [
        "v2x_ip",
      ]);

      // Round-trip back to the DTO preserves the names exactly.
      const back = mapper.mapFromSubscription(api);
      assert.equal(back.SnssaiConfigurations[0].dnnConfigurations[0].dnn, "fast.t-mobile.com");
      assert.equal(back.SnssaiConfigurations[1].dnnConfigurations[0].dnn, "v2x_ip");
    });
  });

  // WNC: the per-DNN PDU session type selector must expand to the right subscriber
  // allowed-session-type set and round-trip back to the UI choice.
  describe("PDU session type selector (WNC)", () => {
    const mkMapper = () => new SubscriptionMapperImpl(new FlowsMapperImpl());

    test("IPV6 -> IPv6-only subscription", () => {
      const dto = defaultSubscriptionDTO();
      dto.SnssaiConfigurations[0].dnnConfigurations[0].pduSessionType = "IPV6";
      const api = mkMapper().mapFromDto(dto);
      assert.deepEqual(api.SessionManagementSubscriptionData[0].dnnConfigurations!["internet"].pduSessionTypes, {
        defaultSessionType: "IPV6",
        allowedSessionTypes: ["IPV6"],
      });
      assert.equal(
        mkMapper().mapFromSubscription(api).SnssaiConfigurations[0].dnnConfigurations[0].pduSessionType,
        "IPV6",
      );
    });

    test("IPV4 -> IPv4-only subscription", () => {
      const dto = defaultSubscriptionDTO();
      dto.SnssaiConfigurations[0].dnnConfigurations[0].pduSessionType = "IPV4";
      const api = mkMapper().mapFromDto(dto);
      assert.deepEqual(api.SessionManagementSubscriptionData[0].dnnConfigurations!["internet"].pduSessionTypes, {
        defaultSessionType: "IPV4",
        allowedSessionTypes: ["IPV4"],
      });
    });

    test("IPV4V6 -> all types allowed", () => {
      const dto = defaultSubscriptionDTO();
      dto.SnssaiConfigurations[0].dnnConfigurations[0].pduSessionType = "IPV4V6";
      const api = mkMapper().mapFromDto(dto);
      assert.deepEqual(api.SessionManagementSubscriptionData[0].dnnConfigurations!["internet"].pduSessionTypes, {
        defaultSessionType: "IPV4V6",
        allowedSessionTypes: ["IPV4", "IPV6", "IPV4V6"],
      });
    });
  });

  describe("OPc subscription", () => {
    const subscriptionWithUpSecurity: Subscription = defaultSubscription();
    subscriptionWithUpSecurity.AuthenticationSubscription.milenage!.op!.opValue = "";
    subscriptionWithUpSecurity.AuthenticationSubscription!.opc!.opcValue =
      "8e27b6af0e692e750f32667a3b14605d";

    const subscriptionWithUpSecurityDTO: SubscriptionDTO = defaultSubscriptionDTO();
    subscriptionWithUpSecurityDTO.auth.operatorCodeType = "OPc";
    subscriptionWithUpSecurityDTO.auth.operatorCode = "8e27b6af0e692e750f32667a3b14605d";

    test("build", () => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromDto(subscriptionWithUpSecurityDTO);
      assert.deepEqual(
        JSON.parse(JSON.stringify(subscription)),
        JSON.parse(JSON.stringify(subscriptionWithUpSecurity)),
      );
    });

    test("parse", () => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromSubscription(subscriptionWithUpSecurity);
      assert.deepEqual(
        JSON.parse(JSON.stringify(subscription)),
        JSON.parse(JSON.stringify(subscriptionWithUpSecurityDTO)),
      );
    });
  });

  describe("OP subscription", () => {
    const subscriptionWithUpSecurity: Subscription = defaultSubscription();
    subscriptionWithUpSecurity.AuthenticationSubscription.milenage!.op!.opValue =
      "8baf473f2f8fd09487cccbd7097c6862";
    subscriptionWithUpSecurity.AuthenticationSubscription!.opc!.opcValue = "";

    const subscriptionWithUpSecurityDTO: SubscriptionDTO = defaultSubscriptionDTO();
    subscriptionWithUpSecurityDTO.auth.operatorCodeType = "OP";
    subscriptionWithUpSecurityDTO.auth.operatorCode = "8baf473f2f8fd09487cccbd7097c6862";

    test("build", () => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromDto(subscriptionWithUpSecurityDTO);
      assert.deepEqual(
        JSON.parse(JSON.stringify(subscription)),
        JSON.parse(JSON.stringify(subscriptionWithUpSecurity)),
      );
    });

    test("parse", () => {
      const subscriptionBuilder = new SubscriptionMapperImpl(new FlowsMapperImpl());
      const subscription = subscriptionBuilder.mapFromSubscription(subscriptionWithUpSecurity);
      assert.deepEqual(
        JSON.parse(JSON.stringify(subscription)),
        JSON.parse(JSON.stringify(subscriptionWithUpSecurityDTO)),
      );
    });
  });
});
